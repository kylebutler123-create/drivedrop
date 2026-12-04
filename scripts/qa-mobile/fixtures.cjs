// Builds a one-time project-bound seed. No network/database calls; no passwords logged.
const {randomBytes} = require('node:crypto');
const bcrypt = require('bcryptjs');
const manifest = require('./schema-manifest.json');
const OLD_PROJECTS = new Set(['srqhjgrhgyyfdaxckjum', 'yozbuuvebzxitoqrvyer', 'gviakvzdhchwqbrqcpks']);
const USERS = [
  {id: 'qa-customer-a', email: 'customer.a@example.invalid', name: 'QA Fictional Customer A', role: 'CUSTOMER'},
  {id: 'qa-customer-b', email: 'customer.b@example.invalid', name: 'QA Fictional Customer B', role: 'CUSTOMER'},
  {id: 'qa-transporter-a', email: 'transporter.a@example.invalid', name: 'QA Fictional Transporter A', role: 'TRANSPORTER'},
  {id: 'qa-transporter-b', email: 'transporter.b@example.invalid', name: 'QA Fictional Transporter B', role: 'TRANSPORTER'},
];
const EXPECTED_COUNTS = {User: 4, TransporterVerification: 2, TransportJob: 7, Quote: 6,
  Booking: 6, BookingPayment: 6, TrackingEvent: 6, Message: 4, Notification: 4};
function validateProjectRef(ref) {
  if (!/^[a-z]{20}$/.test(ref || '') || OLD_PROJECTS.has(ref)) throw new Error('A newly verified QA project reference is required; existing projects are forbidden');
  return ref;
}
const quote = value => value === null ? 'NULL' : typeof value === 'boolean' ? String(value) : typeof value === 'number' ? String(value) : `'${String(value).replaceAll("'", "''")}'`;
const insert = (table, row) => `INSERT INTO public."${table}" (${Object.keys(row).map(x => `"${x}"`).join(',')}) VALUES (${Object.values(row).map(quote).join(',')});`;

async function createFixtureBundle(projectRef, now = new Date()) {
  validateProjectRef(projectRef);
  if (!Number.isFinite(now.getTime())) throw new Error('Invalid fixture clock');
  const createdAt = now.toISOString();
  const collectionDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();
  const credentials = await Promise.all(USERS.map(async user => {
    const password = randomBytes(24).toString('base64url');
    return {...user, password, passwordHash: await bcrypt.hash(password, 12)};
  }));
  const statements = [];
  for (const user of credentials) statements.push(insert('User', {
    id: user.id, email: user.email, name: user.name, role: user.role, passwordHash: user.passwordHash,
    accountStatus: 'ACTIVE', workRestricted: false, dailyJobEmails: false,
    adminNote: 'Synthetic QA fixture. No real identity, delivery or payment.', createdAt,
  }));
  for (const suffix of ['a', 'b']) statements.push(insert('TransporterVerification', {
    id: `qa-verification-${suffix}`, transporterId: `qa-transporter-${suffix}`,
    businessName: `QA Fictional Transport ${suffix.toUpperCase()}`, businessAddress: 'Fictional QA depot; not a real address',
    phone: '00000000000', yearsOperating: 0, status: 'APPROVED', submittedAt: createdAt, reviewedAt: createdAt,
    reviewNote: 'Synthetic fixture approval only. No real verification performed.', createdAt, updatedAt: createdAt,
  }));
  const bookings = [
    {key: 'active-a', pair: 'a', status: 'IN_TRANSIT'},
    {key: 'awaiting-a', pair: 'a', status: 'DELIVERED'},
    {key: 'unpaid-a', pair: 'a', status: 'PENDING_PAYMENT'},
    {key: 'cancelled-a', pair: 'a', status: 'CANCELLED'},
    {key: 'active-b', pair: 'b', status: 'CONFIRMED'},
    {key: 'completed-b', pair: 'b', status: 'DELIVERED', confirmed: true},
  ];
  for (const booking of bookings) {
    const customerId = `qa-customer-${booking.pair}`, transporterId = `qa-transporter-${booking.pair}`;
    const jobId = `qa-job-${booking.key}`, quoteId = `qa-quote-${booking.key}`, bookingId = `qa-booking-${booking.key}`;
    const paid = !['PENDING_PAYMENT', 'CANCELLED'].includes(booking.status);
    statements.push(insert('TransportJob', {id: jobId, customerId, collection: 'QA Fictional Collection Depot',
      delivery: 'QA Fictional Delivery Depot', vehicleMake: 'QA Fictional', vehicleModel: booking.key,
      registration: 'QA TEST', running: true, transportType: 'ANY', vehicleType: 'CAR', collectionDate,
      collectionFrom: '09:00', collectionUntil: '17:00',
      status: booking.status === 'CANCELLED' ? 'CANCELLED' : booking.confirmed ? 'COMPLETED' : 'BOOKED', createdAt}));
    statements.push(insert('Quote', {id: quoteId, jobId, transporterId, pricePence: 10000,
      message: 'Synthetic test quote; no real transport.', status: 'ACCEPTED', expiresAt, createdAt}));
    statements.push(insert('Booking', {id: bookingId, jobId, quoteId, customerId, transporterId, agreedPricePence: 10000,
      status: booking.status, customerConfirmedAt: booking.confirmed ? createdAt : null, createdAt}));
    statements.push(insert('BookingPayment', {id: `qa-payment-${booking.key}`, bookingId, currency: 'GBP',
      transportValuePence: 10000, depositPence: 11000, platformFeePence: 1000, transporterProceedsPence: 10000,
      cancellationDeductionPence: 0, remainingBalancePence: paid ? 0 : 11000, paidPence: paid ? 11000 : 0, refundedPence: 0,
      status: paid ? 'PAID' : booking.status === 'CANCELLED' ? 'CANCELLED' : 'PENDING',
      payoutStatus: booking.status === 'CANCELLED' ? 'CANCELLED' : 'NOT_READY', provider: 'TEST', createdAt, updatedAt: createdAt}));
    statements.push(insert('TrackingEvent', {id: `qa-tracking-${booking.key}`, bookingId, status: booking.status,
      actorId: transporterId, note: 'Synthetic QA status; no real vehicle movement.', createdAt}));
  }
  statements.push(insert('TransportJob', {id: 'qa-job-open-a', customerId: 'qa-customer-a',
    collection: 'QA Fictional Open Collection', delivery: 'QA Fictional Open Delivery',
    vehicleMake: 'QA Fictional', vehicleModel: 'Open request', registration: 'QA TEST', running: true,
    transportType: 'ANY', vehicleType: 'CAR', collectionDate, collectionFrom: '09:00', collectionUntil: '17:00', status: 'OPEN', createdAt}));
  for (const suffix of ['a', 'b']) {
    for (const role of ['customer', 'transporter']) statements.push(insert('Message', {
      id: `qa-message-${role}-${suffix}`, bookingId: `qa-booking-active-${suffix}`, senderId: `qa-${role}-${suffix}`,
      body: `Synthetic QA message from fictional ${role} ${suffix.toUpperCase()}. No real delivery.`, createdAt,
    }));
  }
  for (const user of USERS) statements.push(insert('Notification', {id: `qa-notification-${user.id}`, userId: user.id,
    type: 'DELIVERY', title: 'QA test notification', body: 'Fictional test data only. Payments, email and uploads are unavailable.',
    href: user.role === 'CUSTOMER' ? '/customer' : '/transporter', createdAt}));
  const expected = Object.fromEntries(manifest.tables.map(table => [table, EXPECTED_COUNTS[table] || 0]));
  const countsSql = Object.entries(expected).map(([table, count]) => `SELECT '${table}' AS table_name, ${count} AS expected, count(*)::integer AS actual FROM public."${table}"`).join('\nUNION ALL\n');
  const sql = `-- PRIVATE QA fixture seed: contains password hashes, never plaintext passwords.
-- Target: ${projectRef}. Apply only after the separately reviewed QA baseline.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
SET LOCAL search_path = public, pg_catalog;
DO $seed_preflight$
DECLARE item RECORD; row_count BIGINT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM qa_mobile_control.installation WHERE singleton AND project_ref=${quote(projectRef)}
    AND baseline_version='qa-mobile-v1' AND source_schema_sha256=${quote(manifest.schemaSha256)} AND fixtures_seeded_at IS NULL) THEN
    RAISE EXCEPTION 'QA fixture target/version mismatch or already seeded';
  END IF;
  FOR item IN SELECT unnest(ARRAY[${manifest.tables.map(quote).join(',')}]) AS table_name LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', item.table_name) INTO row_count;
    IF row_count <> 0 THEN RAISE EXCEPTION 'QA fixture seed refuses non-empty application table'; END IF;
  END LOOP;
END $seed_preflight$;
${statements.join('\n')}
DO $seed_postflight$
BEGIN
  IF EXISTS (SELECT 1 FROM (${countsSql}) AS counts WHERE expected <> actual) THEN
    RAISE EXCEPTION 'QA fixture count verification failed';
  END IF;
END $seed_postflight$;
UPDATE qa_mobile_control.installation SET fixtures_seeded_at=now() WHERE singleton;
COMMIT;
`;
  return {sql, expectedCounts: expected, credentials: credentials.map(({passwordHash, ...user}) => user)};
}

module.exports = {createFixtureBundle, validateProjectRef, USERS, EXPECTED_COUNTS};
