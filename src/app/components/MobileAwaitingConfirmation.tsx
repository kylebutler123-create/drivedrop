import type {RequestRow} from './AvailabilityPanel';
import Icon from './ApprovedIcon';
import {compactRouteLabel} from '@/lib/customer-quote-display';
import s from './MobileAwaitingConfirmation.module.css';

const collectionDay = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});
const deadline = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London',
});

function collectionWindow(from: string | null, until: string | null) {
  if (from && until) return `${from}–${until} UK time`;
  if (from) return `From ${from} UK time`;
  if (until) return `By ${until} UK time`;
  return 'Time to be arranged';
}

type Props = {
  request: RequestRow;
  total: string;
  busy: boolean;
  error: string;
  onWithdraw: () => void;
};

export default function MobileAwaitingConfirmation({request, total, busy, error, onWithdraw}: Props) {
  const {job} = request;
  const collection = job.collection || 'Collection to be arranged';
  const delivery = job.delivery || 'Delivery to be arranged';

  return (
    <details className={s.card} aria-busy={busy}>
      <summary>
        <span className={s.status}><Icon name="clock"/>Awaiting transporter confirmation</span>
        <span className={s.head}>
          <span className={s.identity}>
            <span className={s.vehicle}>{[job.vehicleMake, job.vehicleModel].filter(Boolean).join(' ') || 'Vehicle'}</span>
            <span className={s.route}>
              <span className={s.location}>{compactRouteLabel(collection)}</span>
              <Icon name="arrow"/><span className={s.srOnly}> to </span>
              <span className={s.location}>{compactRouteLabel(delivery)}</span>
            </span>
          </span>
          <span className={s.price}><strong className={s.amount}>{total}</strong><small>Total price</small></span>
        </span>
        <span className={s.rule}>
          <span className={s.deadline}>Reply due <time dateTime={request.respondBy}>{deadline.format(new Date(request.respondBy))} UK time</time></span>
          <span className={s.toggle}>
            <span className={s.whenClosed}>View details</span><span className={s.whenOpen}>Hide details</span>
            <Icon name="chevronDown"/>
          </span>
        </span>
      </summary>

      <div className={s.body}>
        <h3>Collection details</h3>
        <dl>
          <div><dt>Collection</dt><dd>{collection}</dd></div>
          <div><dt>Delivery</dt><dd>{delivery}</dd></div>
          <div><dt>Collection date</dt><dd><time dateTime={request.collectionDate}>{collectionDay.format(new Date(request.collectionDate))}</time></dd></div>
          <div><dt>Time window</dt><dd>{collectionWindow(request.collectionFrom, request.collectionUntil)}</dd></div>
          <div><dt>Running condition</dt><dd>{job.running ? 'Starts & drives' : 'Non-running'}</dd></div>
          <div><dt>Transporter</dt><dd>{request.transporterName || 'Name unavailable'}</dd></div>
        </dl>
        <div className={s.payment}>
          <Icon name="shield"/>
          <div>
            <strong>Payment authorised</strong>
            <p>We’ll collect {total} when the transporter confirms. You can withdraw before then without a fee.</p>
            {request.paymentProvider === 'TEST' && <p>Preview simulation — no real card charge.</p>}
          </div>
        </div>
        {error && <p className="availabilityError" role="alert">{error}</p>}
        <button className={s.withdraw} type="button" disabled={busy} onClick={onWithdraw}>
          {busy ? 'Withdrawing…' : 'Withdraw request'}
        </button>
      </div>
    </details>
  );
}
