export default function Loading() {
  return (
    <div className="app-container page-band" aria-busy="true" aria-label="Loading page">
      <div className="skeleton" style={{ width: 160, height: 14, marginBottom: 18 }} />
      <div className="skeleton" style={{ width: 'min(540px, 90%)', height: 56, marginBottom: 16 }} />
      <div className="skeleton" style={{ width: 'min(420px, 78%)', height: 18, marginBottom: 36 }} />
      <div className="skeleton" style={{ width: '100%', height: 280, borderRadius: 20 }} />
    </div>
  );
}
