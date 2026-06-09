import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Droplet, Info, RefreshCw, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const getCompatibleDonors = (type: string): string[] => {
  switch (type) {
    case "O-": return ["O-"];
    case "O+": return ["O+", "O-"];
    case "A-": return ["A-", "O-"];
    case "A+": return ["A+", "A-", "O+", "O-"];
    case "B-": return ["B-", "O-"];
    case "B+": return ["B+", "B-", "O+", "O-"];
    case "AB-": return ["AB-", "A-", "B-", "O-"];
    case "AB+": return ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    default: return [];
  }
};

const getCompatibleRecipients = (type: string): string[] => {
  switch (type) {
    case "O-": return ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    case "O+": return ["A+", "B+", "AB+", "O+"];
    case "A-": return ["A+", "A-", "AB+", "AB-"];
    case "A+": return ["A+", "AB+"];
    case "B-": return ["B+", "B-", "AB+", "AB-"];
    case "B+": return ["B+", "AB+"];
    case "AB-": return ["AB+", "AB-"];
    case "AB+": return ["AB+"];
    default: return [];
  }
};

const BloodCompatibilityCalculator = () => {
  const [selectedType, setSelectedType] = useState<string>("O-");
  const [mode, setMode] = useState<"receive" | "give">("receive"); // receive = showing who can donate, give = showing who can receive

  const compatibleList = mode === "receive" 
    ? getCompatibleDonors(selectedType) 
    : getCompatibleRecipients(selectedType);

  const isCompatible = (type: string) => {
    return type === selectedType || compatibleList.includes(type);
  };

  const resetCalculator = () => {
    setSelectedType("O-");
    setMode("receive");
  };

  return (
    <Card className="shadow-lg border-red-100 bg-gradient-to-br from-white to-red-50/10">
      <CardHeader className="text-center pb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs uppercase font-bold text-blood tracking-wider bg-red-50 px-2.5 py-1 rounded-full border border-red-100">
            Interactive Tool
          </span>
          <Button variant="ghost" size="sm" className="h-8 text-gray-400 hover:text-blood" onClick={resetCalculator}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" /> Reset
          </Button>
        </div>
        <CardTitle className="text-2xl font-bold text-gray-950 flex justify-center items-center gap-1.5">
          <Droplet className="h-6 w-6 text-blood fill-red-100" />
          Blood Compatibility Calculator
        </CardTitle>
        <CardDescription>
          Learn how blood types match. Select a blood type and find compatible donors or recipients.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Toggle Mode */}
        <div className="flex p-1 bg-gray-100 rounded-xl max-w-sm mx-auto">
          <button
            onClick={() => setMode("receive")}
            className={cn(
              "flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200",
              mode === "receive" 
                ? "bg-blood text-white shadow-md" 
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Can Receive From
          </button>
          <button
            onClick={() => setMode("give")}
            className={cn(
              "flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200",
              mode === "give" 
                ? "bg-blood text-white shadow-md" 
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Can Give To
          </button>
        </div>

        {/* Interactive Grid */}
        <div>
          <p className="text-center text-xs font-semibold text-gray-500 mb-4 uppercase tracking-wider">
            {mode === "receive" 
              ? `Select Recipient Type: ${selectedType}` 
              : `Select Donor Type: ${selectedType}`}
          </p>
          <div className="grid grid-cols-4 gap-4 max-w-md mx-auto">
            {BLOOD_TYPES.map((type) => {
              const active = type === selectedType;
              const compatible = isCompatible(type);
              
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={cn(
                    "h-14 sm:h-16 rounded-xl flex flex-col justify-center items-center font-extrabold text-lg sm:text-xl transition-all duration-300 relative border shadow-sm",
                    active 
                      ? "bg-blood text-white border-blood scale-105 ring-4 ring-red-100 z-10" 
                      : compatible
                        ? "bg-red-50 text-blood border-red-200 scale-102 animate-pulse"
                        : "bg-white text-gray-400 border-gray-100 opacity-40 hover:opacity-75 hover:scale-[1.02]"
                  )}
                >
                  {type}
                  {active && (
                    <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-green-500 border-2 border-white shadow flex items-center justify-center">
                      <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping"></span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-white p-4 rounded-xl border border-red-100 shadow-inner space-y-3">
          <h4 className="text-sm font-semibold text-gray-800 flex items-center gap-1.5 border-b pb-2">
            <Info className="h-4 w-4 text-blood" />
            Compatibility Breakdown
          </h4>
          <div className="text-sm text-gray-600 leading-relaxed space-y-2">
            {mode === "receive" ? (
              <p>
                A patient with blood type <strong className="text-blood font-bold">{selectedType}</strong> can receive red blood cells from:{" "}
                <span className="font-bold text-gray-800">{compatibleList.join(", ")}</span>.
              </p>
            ) : (
              <p>
                A donor with blood type <strong className="text-blood font-bold">{selectedType}</strong> can give red blood cells to:{" "}
                <span className="font-bold text-gray-800">{compatibleList.join(", ")}</span>.
              </p>
            )}
            
            {/* Universal Type Notes */}
            {selectedType === "O-" && (
              <div className="bg-red-50/50 p-2.5 rounded border border-red-150 text-xs text-red-800">
                ⭐ <strong>O- is the Universal Donor:</strong> Since it lacks A, B, and Rh antigens, it can be transfused to patients of any blood type. Extremely critical in emergency rooms!
              </div>
            )}
            {selectedType === "AB+" && (
              <div className="bg-green-50/40 p-2.5 rounded border border-green-150 text-xs text-green-800">
                ⭐ <strong>AB+ is the Universal Recipient:</strong> Since it already contains A, B, and Rh antigens, patients with AB+ can safely receive blood from any blood type.
              </div>
            )}

            <div className="text-xs text-gray-400 pt-1 flex gap-1 items-start">
              <HelpCircle className="h-3.5 w-3.5 shrink-0 text-gray-400" />
              <span>Transfusion compatibility relies on the presence of antigens on red blood cells and antibodies in the plasma. Rh+ types can receive from Rh- types, but Rh- types will react against Rh+ blood.</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BloodCompatibilityCalculator;
