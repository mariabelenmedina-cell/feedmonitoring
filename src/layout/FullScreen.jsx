export default function FullScreen({ children }) {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-body-tertiary">
      {children}
    </div>
  );
}
