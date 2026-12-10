import {declarationText} from '@/lib/transporter-declaration';
export default function TransporterDeclaration() {
  return <label className="joinDeclaration"><input type="checkbox" name="insuranceDeclaration" value="yes" required/><span>{declarationText} <b>(required)</b></span></label>;
}
