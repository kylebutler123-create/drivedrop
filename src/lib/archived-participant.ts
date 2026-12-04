// Stripe records the original opaque MoveAMotor user ID in account metadata.
// Keep that reconciliation key for a linked account after removing its login.
const stripeArchivePrefix = 'archived-stripe:';

export function archivedStripeParticipantId(userId: string) {
  return stripeArchivePrefix + userId;
}

export function stripeMetadataUserId(userId: string, accountStatus: string | undefined) {
  if (accountStatus === 'DELETED' && userId.startsWith(stripeArchivePrefix)) {
    return userId.slice(stripeArchivePrefix.length);
  }
  return userId;
}
