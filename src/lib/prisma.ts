import { PrismaClient } from '@prisma/client'
import {resolve} from 'node:path'
import {reviewEnvironmentConfigured} from './mobile-qa-policy'

const globalForPrisma = globalThis as unknown as { demoPrisma?: PrismaClient }
function databaseUrl() {
  if (!reviewEnvironmentConfigured()) return 'postgresql://disabled@127.0.0.1:1/disabled?schema=qa_market'
  const url = new URL(process.env.POSTGRES_PRISMA_URL!)
  url.searchParams.set('schema','qa_market')
  url.searchParams.set('connection_limit','3')
  url.searchParams.set('pool_timeout','10')
  url.searchParams.set('sslmode','require')
  url.searchParams.set('sslaccept','strict')
  url.searchParams.set('sslcert',resolve(process.cwd(),'prisma/certs/supabase-root-2021.crt'))
  return url.toString()
}
export const prisma = globalForPrisma.demoPrisma ?? new PrismaClient({datasources:{db:{url:databaseUrl()}}})
globalForPrisma.demoPrisma = prisma
