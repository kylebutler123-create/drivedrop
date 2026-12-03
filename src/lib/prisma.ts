import { PrismaClient } from '@prisma/client'
import {headers} from 'next/headers'
import {resolve} from 'node:path'
import {assertMobileQaDatabaseOperation} from './mobile-qa-database'
import {mobileQaEnabled, MOBILE_QA_ORIGIN} from './mobile-qa-policy'

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

function databaseUrl(){
 const raw=process.env.POSTGRES_PRISMA_URL?.trim()
 if(!raw)return undefined
 const setParam=(value:string,key:string,next:string)=>{
  const pattern=new RegExp(`([?&])${key}=[^&]*`,'i')
  if(pattern.test(value))return value.replace(pattern,`$1${key}=${next}`)
  return `${value}${value.includes('?')?'&':'?'}${key}=${next}`
 }
 let value=setParam(raw,'connection_limit','3')
 value=setParam(value,'pool_timeout','10')
 if(mobileQaEnabled()){
  // Supabase's database CA is not in the serverless system trust store.
  // Keep verification strict and use the public CA bundled in every function.
  value=setParam(value,'sslmode','require')
  value=setParam(value,'sslaccept','strict')
  value=setParam(value,'sslcert',encodeURIComponent(resolve(process.cwd(),'prisma/certs/supabase-root-2021.crt')))
 }
 return value
}

const basePrisma = globalForPrisma.prisma ?? new PrismaClient({
 datasources:{db:{url:databaseUrl()}}
})

globalForPrisma.prisma = basePrisma

// Independent of middleware: page renders, API handlers and future Server
// Actions cannot mutate fixture data beyond sessions and password changes.
const guardedPrisma = basePrisma.$extends({query: {$allOperations: async ({model, operation, args, query}) => {
 if(mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL===MOBILE_QA_ORIGIN){
  assertMobileQaDatabaseOperation(model,operation,args,await headers())
 }
 return query(args)
}}})
// The query-only extension preserves the existing model/result API, including
// callers typed as Prisma.TransactionClient. Normal deployments use the base.
export const prisma = (mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL===MOBILE_QA_ORIGIN)
 ? guardedPrisma as unknown as PrismaClient : basePrisma
