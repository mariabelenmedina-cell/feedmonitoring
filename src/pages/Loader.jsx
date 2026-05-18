import { Spinner } from 'groovinads-ui';

export default function Loader() {
  return (
    <div className="text-center">
      <Spinner className="mb-3" scale={2} />
      <p className="mb-0 text-body-secondary">Validando sesion de Groovinads...</p>
    </div>
  );
}
