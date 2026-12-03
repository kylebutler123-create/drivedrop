const {test,afterEach}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {X509Certificate}=require('node:crypto');
const swc=require('next/dist/build/swc');
const root=path.resolve(__dirname,'..');
const original={...process.env};
const certificate=path.join(root,'prisma/certs/supabase-root-2021.crt');
afterEach(()=>{for(const key of Object.keys(process.env))if(!(key in original))delete process.env[key];Object.assign(process.env,original);});
function connectionOptions(){
 let options;
 class PrismaClient{constructor(value){options=value}$extends(){return this}}
 const previous=globalThis.prisma;delete globalThis.prisma;
 const cache=new Map();
 function load(file){
  file=path.resolve(root,file);if(!path.extname(file))file+='.ts';
  if(cache.has(file))return cache.get(file);
  const exports={};cache.set(file,exports);
  const {code}=swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}});
  new Function('exports','require',code)(exports,id=>{
   if(id==='@prisma/client')return {PrismaClient};
   if(id==='next/headers')return {headers:async()=>new Headers()};
   if(id.startsWith('.'))return load(path.resolve(path.dirname(file),id));
   return require(id);
  });return exports;
 }
 try{load('src/lib/prisma.ts');return options}catch{throw new Error('Unable to evaluate Prisma configuration')}finally{if(previous)globalThis.prisma=previous;else delete globalThis.prisma;}
}

test('bundled public Supabase CA has the independently checked fingerprint and valid CA signature',()=>{
 const pem=fs.readFileSync(certificate,'utf8');assert.doesNotMatch(pem,/PRIVATE KEY/);
 const cert=new X509Certificate(pem);
 assert.equal(cert.fingerprint256,'80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA');
 assert.equal(cert.ca,true);assert.equal(cert.verify(cert.publicKey),true);
 assert.ok(Date.parse(cert.validFrom)<Date.now());assert.ok(Date.parse(cert.validTo)>Date.now()+86400000);
});

test('QA uses an existing absolute CA path and cannot downgrade strict TLS via the connection URL',()=>{
 process.env.MOBILE_QA_MODE='true';process.env.NEXT_PUBLIC_APP_URL='https://qa.moveamotor.co.uk';
 process.env.POSTGRES_PRISMA_URL='postgresql://fixture:placeholder@127.0.0.1:1/fixture?sslmode=prefer&sslaccept=accept_invalid_certs&sslcert=wrong-path&schema=public';
 const configured=new URL(connectionOptions().datasources.db.url);
 assert.equal(configured.searchParams.get('sslmode'),'require');assert.equal(configured.searchParams.get('sslaccept'),'strict');
 assert.equal(configured.searchParams.get('sslcert'),certificate);assert.equal(path.isAbsolute(configured.searchParams.get('sslcert')),true);
 assert.equal(fs.existsSync(configured.searchParams.get('sslcert')),true);
 assert.equal(configured.searchParams.get('connection_limit'),'3');assert.equal(configured.searchParams.get('pool_timeout'),'10');
 assert.equal(configured.searchParams.get('schema'),'public');
});

test('QA off preserves the existing database and TLS URL parameters',()=>{
 process.env.MOBILE_QA_MODE='false';process.env.NEXT_PUBLIC_APP_URL='https://moveamotor.co.uk';
 const raw='postgresql://fixture:placeholder@127.0.0.1:1/fixture?sslmode=require&sslaccept=strict&sslcert=existing.pem&connection_limit=3&pool_timeout=10';
 process.env.POSTGRES_PRISMA_URL=raw;
 assert.equal(connectionOptions().datasources.db.url,raw);
});
