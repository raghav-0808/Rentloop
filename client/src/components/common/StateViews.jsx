import { AlertCircle, LoaderCircle, PackageOpen } from "lucide-react";

export function LoadingView({ label = "Loading RentLoop…" }) {
  return <div className="rl-state" role="status"><LoaderCircle className="rl-spin" size={22} /><span>{label}</span></div>;
}

export function ErrorView({ message, onRetry }) {
  return (
    <div className="rl-state rl-state-error" role="alert">
      <AlertCircle size={23} />
      <div><strong>That didn’t load.</strong><p>{message}</p></div>
      {onRetry && <button className="rl-button rl-button-quiet" onClick={onRetry} type="button">Try again</button>}
    </div>
  );
}

export function EmptyView({ title, message, action }) {
  return (
    <div className="rl-state rl-state-empty">
      <PackageOpen size={25} />
      <strong>{title}</strong>
      <p>{message}</p>
      {action}
    </div>
  );
}
