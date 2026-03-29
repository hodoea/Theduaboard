import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/page-wrapper";

export default function NotFound() {
  return (
    <PageWrapper className="items-center justify-center bg-background text-center px-6">
      <div className="w-24 h-24 bg-card rounded-full shadow-warm-md flex items-center justify-center mx-auto mb-8">
        <span className="text-4xl">💭</span>
      </div>
      <h1 className="text-5xl font-display text-foreground mb-4">Siden finnes ikke</h1>
      <p className="text-xl text-muted-foreground font-sans mb-10 max-w-md mx-auto">
        Kanskje lenken er feil, eller så har tavlen blitt flyttet.
      </p>
      <Link href="/">
        <Button size="lg" className="shadow-warm-lg">Gå til forsiden</Button>
      </Link>
    </PageWrapper>
  );
}
