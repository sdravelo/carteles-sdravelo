
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Goal, Trophy, Image as ImageIcon, Users } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const posterTypes = [
    { name: 'Resultados', href: '/resultados', description: 'Cartel con los resultados de la jornada.', icon: Trophy },
    { name: 'Fútbol Base', href: '/futbol-base', description: 'Pósters para ligas infantiles.', icon: Goal },
    { name: 'Juvenil', href: '/juvenil', description: 'Cartel específico para el equipo Juvenil.', icon: Users, featured: true },
    { name: 'Regional', href: '/regional', description: 'Cartel específico para el equipo Regional.', icon: Users, featured: true },
    { name: 'Galería', href: '/carteles', description: 'Gestiona tus plantillas y fondos.', icon: ImageIcon },
  ];

  return (
    <section className="w-full py-12 md:py-24 lg:py-32">
      <div className="container px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl lg:text-6xl/none font-headline">
              PosterPro Fútbol
            </h1>
            <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl text-balance">
              Generador profesional de carteles para la S.D. Ravelo.
            </p>
          </div>
        </div>
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3 justify-center">
          {posterTypes.map((type) => {
            const Icon = type.icon;
            return (
              <Link key={type.name} href={type.href} className="group">
                <Card className={`h-full transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-2 border-2 ${type.featured ? 'border-accent/20 hover:border-accent' : 'border-transparent hover:border-primary'}`}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xl font-medium font-headline">{type.name}</CardTitle>
                    <Icon className={`h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors ${type.featured ? 'group-hover:text-accent' : ''}`} />
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{type.description}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
