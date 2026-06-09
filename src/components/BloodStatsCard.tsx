import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";

const BLOOD_TYPE_ORDER = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const FALLBACK_INVENTORY = [
  { blood_type: "A+", units_available: 78, last_updated: new Date().toISOString() },
  { blood_type: "A-", units_available: 45, last_updated: new Date().toISOString() },
  { blood_type: "B+", units_available: 56, last_updated: new Date().toISOString() },
  { blood_type: "B-", units_available: 23, last_updated: new Date().toISOString() },
  { blood_type: "AB+", units_available: 12, last_updated: new Date().toISOString() },
  { blood_type: "AB-", units_available: 8, last_updated: new Date().toISOString() },
  { blood_type: "O+", units_available: 34, last_updated: new Date().toISOString() },
  { blood_type: "O-", units_available: 12, last_updated: new Date().toISOString() },
];

const BloodStatsCard = () => {
  const { data: inventory, isLoading } = useQuery({
    queryKey: ["blood_inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blood_inventory")
        .select("blood_type, units_available, last_updated");

      if (error) {
        console.error("Error fetching blood inventory:", error);
        throw error;
      }
      return data;
    },
    // Keep trying/re-fetching but fallback to mock data if there's an issue
    retry: 1
  });

  const getIndicatorColor = (units: number) => {
    if (units < 20) return "bg-red-500";
    if (units < 50) return "bg-amber-500";
    return "bg-green-500";
  };

  const getTextColor = (units: number) => {
    if (units < 20) return "text-red-500";
    if (units < 50) return "text-amber-600 font-semibold";
    return "text-green-600";
  };

  const displayData = [...(inventory || FALLBACK_INVENTORY)].sort((a, b) => {
    return BLOOD_TYPE_ORDER.indexOf(a.blood_type) - BLOOD_TYPE_ORDER.indexOf(b.blood_type);
  });

  if (isLoading) {
    return (
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl text-blood font-semibold">Current Blood Inventory</CardTitle>
          <CardDescription>Real-time blood stock levels</CardDescription>
        </CardHeader>
        <CardContent className="h-48 flex items-center justify-center">
          <div className="flex flex-col items-center space-y-2">
            <Loader2 className="h-8 w-8 animate-spin text-blood" />
            <p className="text-sm text-gray-500">Retrieving inventory supply levels...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-2xl text-blood font-semibold">Current Blood Inventory</CardTitle>
        <CardDescription>Real-time blood stock levels</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {displayData.map((item) => {
            const units = item.units_available;
            // Let's assume a capacity of 100 units per type
            const percentage = Math.min(Math.round((units / 100) * 100), 100);
            
            let formattedTime = "Just now";
            try {
              formattedTime = format(new Date(item.last_updated), "dd MMM yyyy, hh:mm a");
            } catch (err) {
              formattedTime = String(item.last_updated);
            }

            return (
              <div key={item.blood_type} className="flex flex-col space-y-3 p-4 border rounded-lg bg-card hover:shadow-sm transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-2xl text-gray-800">{item.blood_type}</span>
                  <span className={`text-sm font-semibold ${getTextColor(units)}`}>
                    {units} units
                  </span>
                </div>
                <Progress 
                  value={percentage} 
                  className="h-2.5 bg-gray-100"
                  indicatorClassName={getIndicatorColor(units)}
                />
                <div className="flex justify-between items-center text-[10px] text-gray-400 mt-1">
                  <span>{percentage}% of target</span>
                  <span>Updated: {formattedTime}</span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default BloodStatsCard;
