
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Goal, Trophy } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const posterTypes = [
    { name: 'Fútbol Base', href: '/futbol-base', description: 'Crea pósters para ligas infantiles.' },
    { name: 'Juvenil', href: '/juvenil', description: 'Diseña pósters para partidos de división juvenil.' },
    { name: 'Regional', href: '/regional', description: 'Genera pósters para partidos de ligas regionales.' },
    { name: 'Cartel Resultados', href: '/resultados', description: 'Genera un cartel con los resultados de la jornada.', icon: Trophy, featured: true },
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
              Crea pósters de partidos de fútbol profesionales en minutos. Elige tu tipo de liga, sube tus datos y obtén un diseño impresionante al instante.
            </p>
          </div>
        </div>
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">
          {posterTypes.map((type) => {
            const Icon = type.icon || Goal;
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
