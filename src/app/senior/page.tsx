import { redirect } from 'next/navigation';

export default function SeniorPage() {
  // Redirigir a inicio ya que la pestaña ha sido eliminada por petición del usuario
  redirect('/');
}
