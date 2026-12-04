/** Exactly one private booking photo may be replaced during a device check. */
export const qaEvidence = {
  project: 'yfgalazccebwspcnprig',
  bookingId: 'qa-booking-active-a',
  customerId: 'qa-customer-a',
  uploaderId: 'qa-transporter-a',
  id: 'qa-phone-collection-photo',
  path: 'qa-booking-active-a/qa-transporter-a/phone-collection-photo',
  type: 'COLLECTION' as const,
  maxBytes: 900_000,
};

export function qaEvidenceConfigured() {
  return process.env.MOBILE_QA_DATABASE_PROJECT === qaEvidence.project &&
    process.env.MOBILE_QA_EVIDENCE_STORAGE_URL === `https://${qaEvidence.project}.supabase.co` &&
    Boolean(process.env.MOBILE_QA_EVIDENCE_STORAGE_KEY?.trim());
}

export function qaEvidenceNoteValid(note: unknown) {
  return note === null || (typeof note === 'string' && note.length <= 500 &&
    !['__POC_SIGNATURE__', '__POD_SIGNATURE__'].includes(note));
}

export function qaEvidenceUpsertAllowed(args: any) {
  const create = args?.create;
  return qaEvidenceConfigured() && args?.where?.id === qaEvidence.id && Object.keys(args.where).length === 1 &&
    create?.id === qaEvidence.id && create.bookingId === qaEvidence.bookingId && create.uploaderId === qaEvidence.uploaderId &&
    create.type === qaEvidence.type && create.imageUrl === qaEvidence.path && qaEvidenceNoteValid(create.note) &&
    Object.keys(create).length === 6 && args.update?.note === create.note && Object.keys(args.update).length === 1 &&
    Object.keys(args).every(key => ['where', 'create', 'update'].includes(key));
}
