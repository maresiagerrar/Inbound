import Link from "next/link";
import { Button } from "./ui/button";
import { ArrowLeft } from "lucide-react";

type AppHeaderProps = {
    title: string;
    description?: string;
    backUrl?: string;
};

export default function AppHeader({ title, description, backUrl }: AppHeaderProps) {
    return (
        <div
            className="py-3 px-4 shadow-md"
            style={{
                background: 'linear-gradient(90deg, #FC0 -0.13%, #FC0 29.87%, #FFDE59 72.87%, #FFF0B2 99.87%)',
            }}
        >
            <div className="w-full max-w-7xl mx-auto flex justify-between items-center flex-wrap gap-4">
                <header className="text-left">
                    <h1 
                        className="font-headline text-2xl font-bold tracking-tight"
                        style={{ color: '#D40511' }}
                    >
                        {title}
                    </h1>
                    {description && (
                         <p className="text-sm text-muted-foreground mt-1">
                            {description}
                         </p>
                    )}
                </header>
                {backUrl && (
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <Link href={backUrl}>
                                <ArrowLeft className="mr-2" />
                                Voltar
                            </Link>
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
