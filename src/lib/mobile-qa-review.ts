export const reviewCustomerId = 'qa-customer-a';
export const reviewTransporterId = 'qa-transporter-a';

type ReviewRole = 'CUSTOMER' | 'TRANSPORTER';
type ReviewKind = 'job' | 'quote' | 'request' | 'booking' | 'payment' | 'message' | 'attachment' | 'proof';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isReviewId(value: unknown, kind: ReviewKind): value is string {
  const prefix = `qarev-${kind}-`;
  return typeof value === 'string' && value.startsWith(prefix) && uuid.test(value.slice(prefix.length));
}

export function newReviewId(kind: ReviewKind) {
  return `qarev-${kind}-${crypto.randomUUID()}`;
}

export function reviewActorAllowed(user: {id: string; role: string} | null | undefined, role?: ReviewRole) {
  if (!user || (role && user.role !== role)) return false;
  return (user.role === 'CUSTOMER' && user.id === reviewCustomerId) ||
    (user.role === 'TRANSPORTER' && user.id === reviewTransporterId);
}

export function reviewVehiclePhotoPathValid(path: unknown, jobId?: string): path is string {
  if (typeof path !== 'string') return false;
  const parts = path.split('/');
  if (parts.length !== 3 || parts[0] !== 'review-vehicles' || !isReviewId(parts[1], 'job')) return false;
  const filename = parts[2].split('.');
  return (!jobId || parts[1] === jobId) && filename.length === 2 &&
    uuid.test(filename[0]) && ['jpg', 'png', 'webp'].includes(filename[1]);
}

export function newReviewVehiclePhotoPath(jobId: string, extension: string) {
  const path = `review-vehicles/${jobId}/${crypto.randomUUID()}.${extension}`;
  if (!reviewVehiclePhotoPathValid(path,jobId)) throw new Error('Invalid review vehicle photo path.');
  return path;
}
