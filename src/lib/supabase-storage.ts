import { randomUUID } from 'crypto';
import { StorageClient } from '@supabase/storage-js';
import { MAX_VERIFICATION_UPLOAD_SIZE } from './verification-file-policy';
import {assertMobileQaServiceDisabled, mobileQaConfigurationValid, mobileQaEnabled, MOBILE_QA_ORIGIN} from './mobile-qa-policy';

import {reviewVehiclePhotoPathValid} from './mobile-qa-review';
import {reviewEnvironmentConfigured} from './mobile-qa-policy';
import {qaEvidence, qaEvidenceConfigured} from './mobile-qa-evidence';

export const VERIFICATION_BUCKET = 'transporter-verification';
export const EVIDENCE_BUCKET = 'delivery-evidence';
export const PROFILE_BUCKET = 'transporter-profiles';
export const MESSAGE_BUCKET = 'message-attachments';
export const VEHICLE_PHOTO_BUCKET = 'vehicle-photos';
export const MAX_VEHICLE_PHOTO_SIZE = 900_000;
export const MAX_VERIFICATION_FILE_SIZE = MAX_VERIFICATION_UPLOAD_SIZE;
export const MAX_EVIDENCE_FILE_SIZE = 8 * 1024 * 1024;
export const MAX_PROFILE_FILE_SIZE = 2 * 1024 * 1024;
export const MAX_MESSAGE_FILE_SIZE = 8 * 1024 * 1024;

const verificationTypes: Record<string, string> = {'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
const evidenceTypes: Record<string, string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const profileTypes: Record<string, string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const messageTypes: Record<string, string> = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};

function config(){assertMobileQaServiceDisabled('Storage');const url=process.env.SUPABASE_URL;const serviceRoleKey=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!serviceRoleKey)throw new Error('Supabase storage environment is not configured');return{url:url.replace(/\/$/,''),serviceRoleKey}}
function validate(file:File,types:Record<string,string>,max:number,label:string){const extension=types[file.type];if(!extension)return{ok:false as const,error:`Only ${label} files are allowed`};if(file.size<=0)return{ok:false as const,error:'The selected file is empty'};if(file.size>max)return{ok:false as const,error:`File must be ${Math.round(max/1024/1024)} MB or smaller`};return{ok:true as const,extension}}
function startsWith(bytes:Uint8Array,signature:number[]){return signature.every((value,index)=>bytes[index]===value)}
async function hasValidSignature(file:File){const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());switch(file.type){case'application/pdf':return startsWith(bytes,[0x25,0x50,0x44,0x46,0x2d]);case'image/jpeg':return startsWith(bytes,[0xff,0xd8,0xff]);case'image/png':return startsWith(bytes,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);case'image/webp':return startsWith(bytes,[0x52,0x49,0x46,0x46])&&bytes[8]===0x57&&bytes[9]===0x45&&bytes[10]===0x42&&bytes[11]===0x50;default:return false}}
async function validateWithSignature(file:File,types:Record<string,string>,max:number,label:string){const basic=validate(file,types,max,label);if(!basic.ok)return basic;if(!(await hasValidSignature(file)))return{ok:false as const,error:'File contents do not match the selected file type'};return basic}
type StorageConfig = ReturnType<typeof config>;
function storageHeaders({serviceRoleKey}: StorageConfig): Record<string,string> {
  return serviceRoleKey.startsWith('sb_secret_') ? {apikey:serviceRoleKey}
    : {apikey:serviceRoleKey, Authorization:`Bearer ${serviceRoleKey}`};
}
async function upload(bucket:string,path:string,file:File,storage=config(),replace=false){
  const headers = {...storageHeaders(storage), 'Content-Type':file.type, 'x-upsert':String(replace)};
  const response = await fetch(`${storage.url}/storage/v1/object/${bucket}/${path}`,{
    method:'POST', headers:replace ? {...headers,'cache-control':'max-age=0'} : headers,
    body:await file.arrayBuffer(), redirect:'error', signal:replace ? AbortSignal.timeout(8000) : undefined,
  });
  if(!response.ok){console.error('Private upload failed',response.status);throw new Error('Upload failed')}
}
async function download(bucket:string,path:string,storage=config()){
  return fetch(`${storage.url}/storage/v1/object/authenticated/${bucket}/${path}`,{
    headers:storageHeaders(storage),cache:'no-store',redirect:'error',
  });
}
export async function removeStorageObjects(bucket:string,paths:string[],signal?:AbortSignal){
  const {url,serviceRoleKey}=config();
  return fetch(`${url}/storage/v1/object/${bucket}`, {
    method:'DELETE', headers:{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`,'Content-Type':'application/json'},
    body:JSON.stringify({prefixes:paths}), signal
  });
}
async function remove(bucket:string,path:string){const response=await removeStorageObjects(bucket,[path]);if(!response.ok)console.error('Storage delete failed',response.status,await response.text().catch(()=>''))}

export function validateVerificationFile(file:File){return validateWithSignature(file,verificationTypes,MAX_VERIFICATION_FILE_SIZE,'PDF, JPG/JPEG and PNG')}
// Low-volume financial evidence is stored atomically in the private audit table.
// Keep the multipart request below Vercel's request body limit.
export const MAX_ALTERNATIVE_REFUND_FILE_SIZE = 3 * 1024 * 1024;
export function validateAlternativeRefundFile(file:File){return validateWithSignature(file,verificationTypes,MAX_ALTERNATIVE_REFUND_FILE_SIZE,'PDF, JPG/JPEG and PNG')}
export function createVerificationStoragePath(userId:string,verificationId:string,extension:string){return `${userId}/${verificationId}/${randomUUID()}.${extension}`}
export async function uploadVerificationFile(path:string,file:File){return upload(VERIFICATION_BUCKET,path,file)}
export async function downloadVerificationFile(path:string){return download(VERIFICATION_BUCKET,path)}

// Signed URLs only grant access to one private object; the service key stays server-side.
function verificationStorage(){const {url,serviceRoleKey}=config();return new StorageClient(`${url}/storage/v1`,{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`}).from(VERIFICATION_BUCKET)}
export async function createVerificationUploadUrl(path:string){
  const {data,error}=await verificationStorage().createSignedUploadUrl(path,{upsert:false});
  if(error||!data)throw new Error('Unable to prepare private upload');
  return data.signedUrl;
}
export async function createVerificationDownloadUrl(path:string){
  const {data,error}=await verificationStorage().createSignedUrl(path,60);
  if(error||!data)throw new Error('Unable to retrieve private document');
  return data.signedUrl;
}
export async function removeVerificationFile(path:string){return remove(VERIFICATION_BUCKET,path)}
export async function validateStoredVerificationFile(path:string,expectedType:string,expectedSize:number){
  const response=await downloadVerificationFile(path);
  if(!response.ok||!response.body)return {ok:false as const,error:'Upload not found. Please select the document and try again.'};
  const reader=response.body.getReader();
  const declaredSize=Number(response.headers.get('content-length'));
  const contentType=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if(contentType!==expectedType||(declaredSize>0&&declaredSize!==expectedSize)){
    await reader.cancel();return {ok:false as const,error:'Uploaded file does not match the selected document.'};
  }
  const parts:Uint8Array<ArrayBuffer>[]=[];let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;
      if(size>MAX_VERIFICATION_FILE_SIZE||size>expectedSize){await reader.cancel();return {ok:false as const,error:'File must be 20 MB or smaller and match the selected document.'};}
      parts.push(new Uint8Array(value));
    }
  }finally{reader.releaseLock()}
  if(size!==expectedSize)return {ok:false as const,error:'The upload was incomplete. Please try again.'};
  return validateVerificationFile(new File(parts,'verification-document',{type:expectedType}));
}

export function validateEvidenceFile(file:File){return validateWithSignature(file,evidenceTypes,MAX_EVIDENCE_FILE_SIZE,'JPG/JPEG, PNG and WebP image')}
export function createEvidenceStoragePath(bookingId:string,userId:string,extension:string){return `${bookingId}/${userId}/${randomUUID()}.${extension}`}
function qaEvidenceStorage(path: string) {
  if (!mobileQaEnabled() && process.env.NEXT_PUBLIC_APP_URL !== MOBILE_QA_ORIGIN) return undefined;
  if (path !== qaEvidence.path || !mobileQaConfigurationValid() || !qaEvidenceConfigured()) {
    throw new Error('Storage is disabled in the test environment.');
  }
  return {url:process.env.MOBILE_QA_EVIDENCE_STORAGE_URL!,serviceRoleKey:process.env.MOBILE_QA_EVIDENCE_STORAGE_KEY!};
}
export async function uploadEvidenceFile(path:string,file:File){
  const storage = qaEvidenceStorage(path);
  if (storage) {
    if (file.size > qaEvidence.maxBytes) throw new Error('Test photo is too large.');
    const response = await fetch(`${storage.url}/storage/v1/bucket/${EVIDENCE_BUCKET}`,{
      headers:storageHeaders(storage),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000),
    });
    const bucket = response.ok && await response.json();
    if (!bucket || bucket.id !== EVIDENCE_BUCKET || bucket.public !== false) throw new Error('Private QA evidence bucket unavailable.');
  }
  return upload(EVIDENCE_BUCKET,path,file,storage,Boolean(storage));
}
export async function downloadEvidenceFile(path:string){return download(EVIDENCE_BUCKET,path,qaEvidenceStorage(path))}

export function validateMessageImage(file:File){return validateWithSignature(file,messageTypes,MAX_MESSAGE_FILE_SIZE,'JPG/JPEG, PNG and WebP image')}
export function createMessageStoragePath(bookingId:string,userId:string,extension:string){return `${bookingId}/${userId}/${randomUUID()}.${extension}`}
export async function uploadMessageImage(path:string,file:File){return upload(MESSAGE_BUCKET,path,file)}
export async function downloadMessageImage(path:string){return download(MESSAGE_BUCKET,path)}
export function validateVehiclePhoto(file:File){return validateWithSignature(file,messageTypes,MAX_VEHICLE_PHOTO_SIZE,'JPG/JPEG, PNG and WebP image')}
export function createVehiclePhotoPath(userId:string,extension:string){return `${userId}/${randomUUID()}.${extension}`}
function reviewVehicleStorage(path: string) {
  if (!mobileQaEnabled() && process.env.NEXT_PUBLIC_APP_URL !== MOBILE_QA_ORIGIN) return undefined;
  if (!reviewEnvironmentConfigured() || !qaEvidenceConfigured() || !reviewVehiclePhotoPathValid(path)) {
    throw new Error('Vehicle photo storage is disabled outside the reviewer fixture.');
  }
  return {url: process.env.MOBILE_QA_EVIDENCE_STORAGE_URL!, serviceRoleKey: process.env.MOBILE_QA_EVIDENCE_STORAGE_KEY!};
}
export async function uploadVehiclePhoto(path:string,file:File){
  const storage = reviewVehicleStorage(path);
  if (!storage) return upload(VEHICLE_PHOTO_BUCKET,path,file);
  const response = await fetch(`${storage.url}/storage/v1/bucket/${EVIDENCE_BUCKET}`, {
    headers:storageHeaders(storage), cache:'no-store', redirect:'error', signal:AbortSignal.timeout(4000),
  });
  const bucket = response.ok && await response.json();
  if (!bucket || bucket.id !== EVIDENCE_BUCKET || bucket.public !== false || file.size > MAX_VEHICLE_PHOTO_SIZE) {
    throw new Error('Private review photo storage is unavailable.');
  }
  return upload(EVIDENCE_BUCKET,path,file,storage);
}
export async function downloadVehiclePhoto(path:string){
  const storage = reviewVehicleStorage(path);
  return storage ? download(EVIDENCE_BUCKET,path,storage) : download(VEHICLE_PHOTO_BUCKET,path);
}
export async function removeVehiclePhoto(path:string){
  const storage = reviewVehicleStorage(path);
  if (!storage) return remove(VEHICLE_PHOTO_BUCKET,path);
  const response = await fetch(`${storage.url}/storage/v1/object/${EVIDENCE_BUCKET}`, {
    method:'DELETE', headers:{...storageHeaders(storage),'Content-Type':'application/json'},
    body:JSON.stringify({prefixes:[path]}), redirect:'error', signal:AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error('Unable to remove the review vehicle photo.');
}
export function validateProfileImage(file:File){return validateWithSignature(file,profileTypes,MAX_PROFILE_FILE_SIZE,'JPG/JPEG, PNG and WebP image')}
export type ProfileImageKind='logo'|'transporter'|'truck';
export function createProfileStoragePath(userId:string,kind:ProfileImageKind,extension:string){return `${userId}/${kind}/${randomUUID()}.${extension}`}
export async function uploadProfileImage(path:string,file:File){return upload(PROFILE_BUCKET,path,file)}
export async function removeProfileImage(path:string){return remove(PROFILE_BUCKET,path)}
export function profileImageUrl(path:string|null|undefined){if(!path||mobileQaEnabled()||process.env.NEXT_PUBLIC_APP_URL===MOBILE_QA_ORIGIN)return null;const {url}=config();return `${url}/storage/v1/object/public/${PROFILE_BUCKET}/${path}`}
