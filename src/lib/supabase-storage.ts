import { randomUUID } from 'crypto';
import { StorageClient } from '@supabase/storage-js';
import { MAX_VERIFICATION_UPLOAD_SIZE } from './verification-file-policy';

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

function config(){const url=process.env.SUPABASE_URL;const serviceRoleKey=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!serviceRoleKey)throw new Error('Supabase storage environment is not configured');return{url:url.replace(/\/$/,''),serviceRoleKey}}
function validate(file:File,types:Record<string,string>,max:number,label:string){const extension=types[file.type];if(!extension)return{ok:false as const,error:`Only ${label} files are allowed`};if(file.size<=0)return{ok:false as const,error:'The selected file is empty'};if(file.size>max)return{ok:false as const,error:`File must be ${Math.round(max/1024/1024)} MB or smaller`};return{ok:true as const,extension}}
function startsWith(bytes:Uint8Array,signature:number[]){return signature.every((value,index)=>bytes[index]===value)}
async function hasValidSignature(file:File){const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());switch(file.type){case'application/pdf':return startsWith(bytes,[0x25,0x50,0x44,0x46,0x2d]);case'image/jpeg':return startsWith(bytes,[0xff,0xd8,0xff]);case'image/png':return startsWith(bytes,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);case'image/webp':return startsWith(bytes,[0x52,0x49,0x46,0x46])&&bytes[8]===0x57&&bytes[9]===0x45&&bytes[10]===0x42&&bytes[11]===0x50;default:return false}}
async function validateWithSignature(file:File,types:Record<string,string>,max:number,label:string){const basic=validate(file,types,max,label);if(!basic.ok)return basic;if(!(await hasValidSignature(file)))return{ok:false as const,error:'File contents do not match the selected file type'};return basic}
async function upload(bucket:string,path:string,file:File){const{url,serviceRoleKey}=config();const response=await fetch(`${url}/storage/v1/object/${bucket}/${path}`,{method:'POST',headers:{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`,'Content-Type':file.type,'x-upsert':'false'},body:await file.arrayBuffer()});if(!response.ok){console.error('Private upload failed',response.status,await response.text().catch(()=>''));throw new Error('Upload failed')}}
async function download(bucket:string,path:string){const{url,serviceRoleKey}=config();return fetch(`${url}/storage/v1/object/authenticated/${bucket}/${path}`,{headers:{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`},cache:'no-store'})}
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
function privateStorage(bucket:string){const {url,serviceRoleKey}=config();return new StorageClient(`${url}/storage/v1`,{apikey:serviceRoleKey,Authorization:`Bearer ${serviceRoleKey}`}).from(bucket)}
export async function createVerificationUploadUrl(path:string){
  const {data,error}=await privateStorage(VERIFICATION_BUCKET).createSignedUploadUrl(path,{upsert:false});
  if(error||!data)throw new Error('Unable to prepare private upload');
  return data.signedUrl;
}
export async function createVerificationDownloadUrl(path:string){
  const {data,error}=await privateStorage(VERIFICATION_BUCKET).createSignedUrl(path,60);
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
export async function uploadEvidenceFile(path:string,file:File){return upload(EVIDENCE_BUCKET,path,file)}
export async function downloadEvidenceFile(path:string){return download(EVIDENCE_BUCKET,path)}

export function validateMessageImage(file:File){return validateWithSignature(file,messageTypes,MAX_MESSAGE_FILE_SIZE,'JPG/JPEG, PNG and WebP image')}
export function createMessageStoragePath(bookingId:string,userId:string,extension:string){return `${bookingId}/${userId}/${randomUUID()}.${extension}`}
export async function uploadMessageImage(path:string,file:File){return upload(MESSAGE_BUCKET,path,file)}
export async function downloadMessageImage(path:string){return download(MESSAGE_BUCKET,path)}
export function validateVehiclePhoto(file:File){return validateWithSignature(file,messageTypes,MAX_VEHICLE_PHOTO_SIZE,'JPG/JPEG, PNG and WebP image')}
export function createVehiclePhotoPath(userId:string,extension:string){return `${userId}/${randomUUID()}.${extension}`}
export async function uploadVehiclePhoto(path:string,file:File){return upload(VEHICLE_PHOTO_BUCKET,path,file)}
export async function downloadVehiclePhoto(path:string){return download(VEHICLE_PHOTO_BUCKET,path)}
export async function removeVehiclePhoto(path:string){return remove(VEHICLE_PHOTO_BUCKET,path)}

export function validateProfileImage(file:File){return validateWithSignature(file,profileTypes,MAX_PROFILE_FILE_SIZE,'JPG/JPEG, PNG and WebP image')}
export type ProfileImageKind='logo'|'transporter'|'truck';
export function createProfileStoragePath(userId:string,kind:ProfileImageKind,extension:string){return `${userId}/${kind}/${randomUUID()}.${extension}`}
export async function uploadProfileImage(path:string,file:File){return upload(PROFILE_BUCKET,path,file)}
export async function removeProfileImage(path:string){return remove(PROFILE_BUCKET,path)}
export function profileImageUrl(path:string|null|undefined){if(!path)return null;const {url}=config();return `${url}/storage/v1/object/public/${PROFILE_BUCKET}/${path}`}

// Inboxes cannot use a transporter's signed-in session. Scope each image URL to
// one vehicle photo and keep it usable through the daily digest's retry window.
export async function dailyJobPhotoUrls(paths:string[]): Promise<Map<string,string>> {
  const urls = new Map<string,string>();
  if (!paths.length) return urls;
  try {
    const {data, error} = await privateStorage(VEHICLE_PHOTO_BUCKET).createSignedUrls(paths, 3 * 24 * 60 * 60);
    if (error) throw error;
    for (const photo of data ?? []) {
      if (photo.path && photo.signedUrl && !photo.error) urls.set(photo.path, photo.signedUrl);
    }
  } catch {
    // The job details are still useful if storage is temporarily unavailable.
    console.warn('Daily job summary vehicle photos unavailable');
  }
  return urls;
}
