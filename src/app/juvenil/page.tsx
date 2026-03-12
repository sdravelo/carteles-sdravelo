import { PosterEditor } from "@/components/poster/poster-editor";
import { BackButton } from "@/components/back-button";

export default function JuvenilPage() {
    return (
        <div className="min-h-screen bg-background">
            <BackButton />
            <PosterEditor posterType="Juvenil" />
        </div>
    );
}
