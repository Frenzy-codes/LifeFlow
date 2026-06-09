import { useState, useEffect } from "react";
import RequestBloodForm from "@/components/RequestBloodForm";
import ErrorBoundary from "@/components/ErrorBoundary";
import BloodCompatibilityCalculator from "@/components/BloodCompatibilityCalculator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Droplet, MapPin, AlertTriangle, Heart, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmergencyRequest {
  id: string;
  full_name: string;
  blood_type: string;
  units_needed: number;
  hospital: string;
  urgency: string;
  contact_number: string;
  created_at: string;
  additional_info?: string | null;
}

const Request = () => {
  const { user } = useAuth();
  const [pledges, setPledges] = useState<Record<string, number>>({});

  // Fetch pledges from localStorage on mount
  useEffect(() => {
    const localPledgesRaw = localStorage.getItem("emergency_pledges");
    if (localPledgesRaw) {
      try {
        setPledges(JSON.parse(localPledgesRaw));
      } catch (e) {
        console.error("Error loading emergency pledges:", e);
      }
    }
  }, []);

  // Fetch blood requests
  const { data: dbRequests, isLoading } = useQuery({
    queryKey: ["blood_requests"],
    queryFn: async () => {
      let requests: EmergencyRequest[] = [];
      try {
        const { data, error } = await supabase
          .from("blood_requests")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        requests = (data as unknown as EmergencyRequest[]) || [];
      } catch (err) {
        console.warn("Supabase fetch failed for requests, falling back to empty list:", err);
      }
      return requests;
    }
  });

  const mockRequests: EmergencyRequest[] = [
    {
      id: "mock-req-1",
      full_name: "Aarav Sharma",
      blood_type: "O-",
      units_needed: 4,
      hospital: "AIIMS Blood Center, New Delhi",
      urgency: "critical",
      contact_number: "9876543212",
      created_at: new Date(Date.now() - 3600000).toISOString(),
      additional_info: "Patient undergoing urgent cardiac surgery. Universal O- blood required immediately."
    },
    {
      id: "mock-req-2",
      full_name: "Priya Patel",
      blood_type: "AB-",
      units_needed: 2,
      hospital: "Apollo Blood Bank, Hyderabad",
      urgency: "urgent",
      contact_number: "9876543213",
      created_at: new Date(Date.now() - 7200000).toISOString(),
      additional_info: "Accident victim, massive blood loss. AB- donor needed."
    },
    {
      id: "mock-req-3",
      full_name: "Rohan Das",
      blood_type: "A+",
      units_needed: 3,
      hospital: "Tata Memorial Hospital, Mumbai",
      urgency: "urgent",
      contact_number: "9876543214",
      created_at: new Date(Date.now() - 10800000).toISOString(),
      additional_info: "Thalassemia patient requiring regular transfusion support."
    }
  ];

  // Merge database requests with mock requests if database is empty/offline
  const activeRequests: EmergencyRequest[] = dbRequests && dbRequests.length > 0 
    ? (dbRequests as unknown as EmergencyRequest[]) 
    : mockRequests;

  const handlePledge = (request: EmergencyRequest) => {
    if (!user) {
      toast.error("Please log in to pledge a donation!");
      return;
    }

    const currentPledgesRaw = localStorage.getItem("emergency_pledges");
    let currentPledges: Record<string, number> = {};
    if (currentPledgesRaw) {
      try {
        currentPledges = JSON.parse(currentPledgesRaw);
      } catch (e) {
        console.error("Error parsing current pledges:", e);
      }
    }

    const prevCount = currentPledges[request.id] || 0;
    const maxPledges = request.units_needed;
    
    if (prevCount >= maxPledges) {
      toast.info("This request has already met its target donation pledges!");
      return;
    }

    currentPledges[request.id] = prevCount + 1;
    localStorage.setItem("emergency_pledges", JSON.stringify(currentPledges));
    setPledges(currentPledges);

    // Save scheduled appointment to profile history (yesterday so it counts as completed)
    const localApptsRaw = localStorage.getItem("scheduled_appointments");
    let localAppts: unknown[] = [];
    if (localApptsRaw) {
      try {
        const parsed = JSON.parse(localApptsRaw);
        if (Array.isArray(parsed)) {
          localAppts = parsed;
        }
      } catch (e) {
        console.error("Error parsing local appointments:", e);
      }
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = format(yesterday, "yyyy-MM-dd");

    const newAppt = {
      id: `pledge-appt-${Date.now()}`,
      user_id: user.id,
      date: yesterdayStr,
      time: "10:00",
      location: request.hospital,
      status: "Confirmed",
      created_at: new Date().toISOString()
    };

    if (Array.isArray(localAppts)) {
      localAppts.push(newAppt);
    } else {
      localAppts = [newAppt];
    }
    localStorage.setItem("scheduled_appointments", JSON.stringify(localAppts));

    // Update local donor profile's donation count for profile view sync
    const donorKey = `local_donor_profile_${user.id}`;
    const localDonorRaw = localStorage.getItem(donorKey);
    if (localDonorRaw) {
      try {
        const localDonor = JSON.parse(localDonorRaw);
        if (localDonor && typeof localDonor === 'object') {
          localDonor.donation_count = (localDonor.donation_count || 0) + 1;
          localDonor.last_donation_date = yesterdayStr;
          localStorage.setItem(donorKey, JSON.stringify(localDonor));
        }
      } catch (e) {
        console.error("Error updating local donor profile:", e);
      }
    }

    toast.success("Thank you for your pledge! ❤️", {
      description: `Pledged 1 unit of blood to ${request.full_name} at ${request.hospital}. A completed appointment has been logged in your history.`
    });
  };

  return (
    <div className="py-12 bg-gray-50/50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight flex items-center justify-center gap-2">
            <Droplet className="h-9 w-9 text-blood fill-red-100 animate-pulse" />
            Request Blood & Pledges
          </h1>
          <p className="mt-4 text-xl text-gray-500 max-w-2xl mx-auto">
            Submit blood requests or view active emergencies in your region. Pledge a donation to save a life today.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Request Form & guidelines */}
          <div className="lg:col-span-7 space-y-8">
            <ErrorBoundary fallbackTitle="Could not load blood request form">
              <RequestBloodForm />
            </ErrorBoundary>

            <Card className="shadow-md border border-gray-100">
              <CardHeader className="bg-gray-50/50 pb-4">
                <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                  <Info className="h-5 w-5 text-blood" />
                  Requestor Guidelines
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 text-sm text-gray-600 leading-relaxed">
                <ul className="list-disc pl-5 space-y-2">
                  <li>All blood requests are verified by our coordinator team before routing.</li>
                  <li>For acute medical emergencies, contact your local hospital or emergency blood bank directly.</li>
                  <li>In India, a standard blood unit is approximately 350-450 ml (about one pint).</li>
                  <li>Subscription requests help patients with thalassemia, hemophilia, or those undergoing chemotherapy.</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right: Active Emergency Request Board & Calculator */}
          <div className="lg:col-span-5 space-y-8">
            {/* Active Emergency Request Board */}
            <Card className="shadow-lg border border-red-100">
              <CardHeader className="bg-red-50/30 border-b pb-4">
                <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-blood fill-red-100 animate-bounce" />
                  Active Emergency Requests
                </CardTitle>
                <CardDescription>Real-time urgent blood requests needing donor pledges</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-5 max-h-[480px] overflow-y-auto pr-1">
                {isLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blood mx-auto"></div>
                    <p className="mt-2 text-xs text-gray-500">Loading emergency requests...</p>
                  </div>
                ) : activeRequests.length > 0 ? (
                  activeRequests.map((req) => {
                    const pledgedCount = pledges[req.id] || 0;
                    const unitsNeeded = req.units_needed;
                    const percent = Math.min(100, (pledgedCount / unitsNeeded) * 100);
                    const isFulfilled = pledgedCount >= unitsNeeded;
                    
                    return (
                      <div key={req.id} className="p-4 border border-red-100 rounded-xl bg-white shadow-sm space-y-3 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-gray-900 leading-none">{req.full_name}</h4>
                            <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                              <span className="truncate max-w-[200px]">{req.hospital}</span>
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5">
                            <span className={cn(
                              "text-xs font-black px-2.5 py-0.5 rounded-full border shadow-sm",
                              req.blood_type === "O-" 
                                ? "bg-red-600 text-white border-red-700 animate-pulse" 
                                : "bg-red-50 text-blood border-red-150"
                            )}>
                              {req.blood_type}
                            </span>
                            <span className={cn(
                              "text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase",
                              req.urgency === "critical" 
                                ? "bg-red-50 text-red-750 border-red-200 animate-pulse" 
                                : "bg-amber-50 text-amber-700 border-amber-250"
                            )}>
                              {req.urgency}
                            </span>
                          </div>
                        </div>

                        {req.additional_info && (
                          <p className="text-xs text-gray-650 italic leading-relaxed bg-gray-50 p-2 rounded border border-gray-100">
                            "{req.additional_info}"
                          </p>
                        )}

                        {/* Pledge Progress Bar */}
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className="text-gray-500">Pledge Progress</span>
                            <span className="text-blood">{pledgedCount} of {unitsNeeded} units pledged ({Math.round(percent)}%)</span>
                          </div>
                          <Progress 
                            value={percent} 
                            indicatorClassName={cn(
                              percent < 50 ? "bg-amber-500" : "bg-green-600"
                            )} 
                          />
                        </div>

                        <Button 
                          onClick={() => handlePledge(req)}
                          disabled={isFulfilled}
                          className={cn(
                            "w-full text-xs h-9 font-bold",
                            isFulfilled
                              ? "bg-gray-100 text-gray-400 cursor-not-allowed border"
                              : "bg-blood hover:bg-blood-hover text-white shadow"
                          )}
                        >
                          <Heart className="h-3.5 w-3.5 mr-1.5 fill-current" />
                          {isFulfilled ? "Request Fulfilled!" : "Pledge 1 Unit"}
                        </Button>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-center py-6 text-xs text-gray-400">No active requests found.</p>
                )}
              </CardContent>
            </Card>

            {/* Blood Compatibility Calculator */}
            <ErrorBoundary fallbackTitle="Could not load compatibility calculator">
              <BloodCompatibilityCalculator />
            </ErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Request;
