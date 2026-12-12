export default function Loading() {
  return (
    <div className="site-loader" role="status" aria-label="Loading portfolio">
      <div className="site-loader-ring">
        <div className="site-loader-mark">KV</div>
      </div>
      <span className="site-loader-label">Loading experience</span>
    </div>
  );
}
