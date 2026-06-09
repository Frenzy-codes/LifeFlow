import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Droplet, Heart, Shield, Award, Users } from "lucide-react";

const Hero = () => {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-red-50/40 via-white to-white py-16 lg:py-24">
      {/* Background blobs for premium depth */}
      <div className="absolute top-0 left-1/4 -translate-x-1/2 w-80 h-80 rounded-full bg-red-100/50 filter blur-3xl -z-10 animate-pulse" style={{ animationDuration: '6s' }}></div>
      <div className="absolute bottom-10 right-1/4 translate-x-1/2 w-96 h-96 rounded-full bg-rose-50/60 filter blur-3xl -z-10 animate-pulse" style={{ animationDuration: '8s' }}></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Text Content */}
          <div className="lg:col-span-7 space-y-6 sm:text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-100 text-blood text-xs font-semibold uppercase tracking-wider">
              <Heart className="h-3.5 w-3.5 fill-blood text-blood" />
              Saving lives every second
            </div>
            
            <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl lg:leading-tight">
              Give the gift of <br />
              <span className="bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">
                life with LifeFlow
              </span>
            </h1>
            
            <p className="mt-3 text-base text-gray-505 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0 leading-relaxed text-gray-500">
              Your single donation can save up to three lives. Join thousands of regular donors and find compatible blood matches or schedule donations in your area instantly.
            </p>
            
            <div className="mt-5 sm:mt-8 flex flex-col sm:flex-row justify-center lg:justify-start gap-4">
              <Button size="lg" className="bg-blood hover:bg-blood-hover text-white px-8 py-6 rounded-xl shadow-lg shadow-red-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200" asChild>
                <Link to="/appointments">
                  <Droplet className="mr-2 h-5 w-5 fill-white" />
                  Become a Donor
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="border-red-200 text-blood hover:bg-red-50 px-8 py-6 rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200" asChild>
                <Link to="/banks">Find Blood Banks</Link>
              </Button>
            </div>

            {/* Quick Metrics Grid */}
            <div className="pt-8 border-t border-gray-100 grid grid-cols-3 gap-4 max-w-lg sm:mx-auto lg:mx-0">
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 flex items-center justify-center lg:justify-start">
                  1,500+
                </p>
                <p className="text-xs sm:text-sm text-gray-500 font-medium flex items-center justify-center lg:justify-start gap-1">
                  <Users className="h-3.5 w-3.5 text-blood" /> Active Donors
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 flex items-center justify-center lg:justify-start">
                  50+
                </p>
                <p className="text-xs sm:text-sm text-gray-500 font-medium flex items-center justify-center lg:justify-start gap-1">
                  <Shield className="h-3.5 w-3.5 text-blood" /> Hospitals
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-950 flex items-center justify-center lg:justify-start">
                  4,500+
                </p>
                <p className="text-xs sm:text-sm text-gray-500 font-medium flex items-center justify-center lg:justify-start gap-1">
                  <Award className="h-3.5 w-3.5 text-blood" /> Lives Saved
                </p>
              </div>
            </div>
          </div>

          {/* Graphical Right Panel */}
          <div className="lg:col-span-5 relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-red-600 to-rose-400 rounded-3xl rotate-3 scale-[1.02] opacity-10 blur-xl"></div>
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-[480px]">
              <img
                className="h-full w-full object-cover transform hover:scale-105 transition-transform ease-out"
                style={{ transitionDuration: '8s' }}
                src="https://images.unsplash.com/photo-1615461066841-6116e61058f4?ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&q=80"
                alt="Blood donation process with caring nurses"
              />
              {/* Glassmorphic Badge overlay */}
              <div className="absolute bottom-4 left-4 right-4 bg-white/75 backdrop-blur-md p-4 rounded-2xl border border-white/40 shadow-lg flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blood flex items-center justify-center text-white shrink-0 shadow-md">
                  <Heart className="h-5 w-5 fill-white" />
                </div>
                <div className="leading-snug">
                  <p className="text-xs font-semibold text-gray-500">Every donation counts</p>
                  <p className="text-sm font-bold text-gray-900">Make an appointment today</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Hero;
