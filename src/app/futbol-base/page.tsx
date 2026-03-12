import { FutbolBaseEditor } from "@/components/futbol-base/futbol-base-editor";
import { BackButton } from "@/components/back-button";

export default function FutbolBasePage() {
    return (
        <div className="min-h-screen bg-background">
            <BackButton />
            <FutbolBaseEditor />
        </div>
    );
}
