export const declarationVersion = '2026-12-10';
export const declarationText = 'I confirm I hold and will maintain the licences and insurance needed for each job I accept, including cover for the customer’s vehicle while I drive or carry it.';

export function hasDeclaration(user: {insuranceDeclaredAt?: Date | string | null; insuranceDeclarationVersion?: string | null}) {
  return Boolean(user.insuranceDeclaredAt && user.insuranceDeclarationVersion === declarationVersion);
}
