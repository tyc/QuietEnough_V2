import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MapPin, Wifi, Volume2, Lock, Coffee, Star, Play } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      <header className="container mx-auto px-4 py-6 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <MapPin className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-2xl font-bold">Quiet Enough?</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild data-testid="button-try-demo-header">
            <a href="/api/demo-login">
              <Play className="w-4 h-4 mr-1" />
              Try Demo
            </a>
          </Button>
          <Button asChild data-testid="button-login-header">
            <a href="/api/login">Sign In</a>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold mb-6" data-testid="text-hero-title">
            Find Your Perfect
            <br />
            <span className="text-primary">Video Call Spot</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="text-hero-subtitle">
            Discover and rate coffee shops, coworking spaces, and quiet locations 
            perfect for your next video conference. Never worry about background noise again.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Button size="lg" asChild data-testid="button-get-started">
              <a href="/api/login">Get Started</a>
            </Button>
            <Button size="lg" variant="outline" asChild data-testid="button-try-demo">
              <a href="/api/demo-login">
                <Play className="w-5 h-5 mr-2" />
                Try Demo (10 min)
              </a>
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <FeatureCard
            icon={<Volume2 className="w-8 h-8" />}
            title="Noise Level"
            description="Know how quiet a place is before you arrive"
          />
          <FeatureCard
            icon={<Wifi className="w-8 h-8" />}
            title="WiFi Quality"
            description="Find spots with reliable, fast internet"
          />
          <FeatureCard
            icon={<Lock className="w-8 h-8" />}
            title="Privacy"
            description="Discover private corners for confidential calls"
          />
          <FeatureCard
            icon={<Coffee className="w-8 h-8" />}
            title="Coffee Quality"
            description="Because good coffee makes meetings better"
          />
        </div>

        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8 mt-8">
            <StepCard
              number={1}
              title="Explore the Map"
              description="Browse locations on our interactive map or search by area"
            />
            <StepCard
              number={2}
              title="Check Ratings"
              description="See detailed ratings for noise, WiFi, privacy, and coffee"
            />
            <StepCard
              number={3}
              title="Rate & Share"
              description="Help others by rating locations you've visited"
            />
          </div>
        </div>

        <div className="text-center bg-card rounded-2xl p-8 border">
          <div className="flex items-center justify-center gap-1 mb-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className="w-8 h-8 fill-primary text-primary" />
            ))}
          </div>
          <h2 className="text-2xl font-bold mb-2">Join Our Community</h2>
          <p className="text-muted-foreground mb-6">
            Help make remote work better for everyone
          </p>
          <Button size="lg" asChild data-testid="button-join-community">
            <a href="/api/login">Start Rating Locations</a>
          </Button>
        </div>
      </main>

      <footer className="container mx-auto px-4 py-8 text-center text-muted-foreground">
        <p>Find your quiet space for the perfect video call</p>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <Card className="p-6 text-center">
      <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
        {icon}
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </Card>
  );
}

function StepCard({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
        {number}
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
