import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, Copy, Check, Info, Loader2 } from "lucide-react";

const formSchema = z.object({
  fullName: z.string().min(2, {
    message: "Full name must be at least 2 characters.",
  }),
  contactNumber: z.string().min(10, {
    message: "Please enter a valid contact number.",
  }),
  bloodType: z.string({
    required_error: "Please select a blood type.",
  }),
  unitsNeeded: z.string().min(1, {
    message: "Please enter the number of units needed.",
  }),
  hospital: z.string().min(2, {
    message: "Hospital name must be at least 2 characters.",
  }),
  urgency: z.string({
    required_error: "Please select urgency level.",
  }),
  isRecurring: z.boolean().default(false),
  subscriptionFrequency: z.string().optional(),
  additionalInfo: z.string().optional(),
});

interface AiMatchingResult {
  compatibleTypes: string[];
  outreachMessage: string;
}

const getCompatibleBloodTypes = (type: string): string[] => {
  switch (type) {
    case "O-": return ["O-"];
    case "O+": return ["O+", "O-"];
    case "A-": return ["A-", "O-"];
    case "A+": return ["A+", "A-", "O+", "O-"];
    case "B-": return ["B-", "O-"];
    case "B+": return ["B+", "B-", "O+", "O-"];
    case "AB-": return ["AB-", "A-", "B-", "O-"];
    case "AB+": return ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
    default: return [type];
  }
};

const generateLocalAiMatch = (bloodType: string, urgency: string, hospital: string): AiMatchingResult => {
  const compatible = getCompatibleBloodTypes(bloodType);
  const urgencyLabels: Record<string, string> = {
    critical: "CRITICAL (Immediate assistance needed)",
    urgent: "URGENT (Required within 24 hours)",
    standard: "STANDARD (Needed within 2-3 days)",
    scheduled: "SCHEDULED PROCEDURE"
  };
  const urgencyText = urgencyLabels[urgency] || urgency;
  
  const outreachMessage = `🚨 EMERGENCY BLOOD REQUEST: ${bloodType} 🚨\n\n` +
    `A patient at ${hospital} needs ${bloodType} blood. We are seeking compatible donors immediately.\n\n` +
    `📍 Hospital: ${hospital}\n` +
    `🩸 Blood Type Needed: ${bloodType}\n` +
    `⚠️ Urgency Level: ${urgencyText}\n` +
    `✅ Compatible Donor Blood Types: ${compatible.join(", ")}\n\n` +
    `Did you know? O- is the universal donor and can help patients of any blood type. AB+ is the universal recipient and can receive blood from any type. ` +
    `If you have a compatible blood type, please check your eligibility and coordinate a donation right away.\n\n` +
    `Please contact the hospital or register via LifeFlow to confirm your donation. Every donation saves lives.`;

  return {
    compatibleTypes: compatible,
    outreachMessage
  };
};

const RequestBloodForm = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [aiResult, setAiResult] = useState<AiMatchingResult | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  useEffect(() => {
    if (!user && !authLoading) {
      toast.error("Please log in to request blood");
      navigate("/login");
    }
  }, [user, authLoading, navigate]);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      contactNumber: "",
      unitsNeeded: "1",
      hospital: "",
      isRecurring: false,
      additionalInfo: "",
    },
  });

  const isRecurring = form.watch("isRecurring");

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Outreach message copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast.error("You must be logged in to submit a request");
      return;
    }
    
    try {
      console.log("Submitting blood request:", {
        user_id: user.id,
        full_name: values.fullName,
        contact_number: values.contactNumber,
        blood_type: values.bloodType,
        units_needed: parseInt(values.unitsNeeded),
        hospital: values.hospital,
        urgency: values.urgency,
        additional_info: values.additionalInfo,
        status: "Pending"
      });

      const { error } = await supabase
        .from("blood_requests")
        .insert({
          user_id: user.id,
          full_name: values.fullName,
          contact_number: values.contactNumber,
          blood_type: values.bloodType,
          units_needed: parseInt(values.unitsNeeded),
          hospital: values.hospital,
          urgency: values.urgency,
          additional_info: values.additionalInfo || null,
          status: "Pending"
        });
      
      if (error) {
        console.error("Error details:", error);
        throw error;
      }
      
      toast.success("Blood request submitted successfully!", {
        description: values.isRecurring 
          ? "We've registered your recurring blood need." 
          : "We will notify matching donors about your request.",
      });

      // Call AI Donor Matching API
      setIsAiLoading(true);
      try {
        const { data, error: fnError } = await supabase.functions.invoke("ai-match-donors", {
          body: {
            blood_type: values.bloodType,
            urgency: values.urgency,
            hospital: values.hospital
          }
        });
        if (fnError) throw fnError;
        if (data) {
          setAiResult(data);
        } else {
          throw new Error("Empty response from AI edge function");
        }
      } catch (aiErr) {
        console.warn("Using local rules-based compatibility engine.", aiErr);
        const fallback = generateLocalAiMatch(values.bloodType, values.urgency, values.hospital);
        setAiResult(fallback);
      } finally {
        setIsAiLoading(false);
      }

      form.reset({
        fullName: "",
        contactNumber: "",
        unitsNeeded: "1",
        hospital: "",
        isRecurring: false,
        additionalInfo: "",
      });
    } catch (error) {
      console.error("Error submitting blood request:", error);
      toast.error("Failed to submit blood request");
    }
  }

  return (
    <div className="space-y-8">
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl text-blood font-semibold">Request Blood</CardTitle>
          <CardDescription>Fill out this form to request blood for a patient</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Patient/Requestor Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Number</FormLabel>
                      <FormControl>
                        <Input placeholder="(123) 456-7890" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="bloodType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Blood Type Needed</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select blood type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="A+">A+</SelectItem>
                          <SelectItem value="A-">A-</SelectItem>
                          <SelectItem value="B+">B+</SelectItem>
                          <SelectItem value="B-">B-</SelectItem>
                          <SelectItem value="AB+">AB+</SelectItem>
                          <SelectItem value="AB-">AB-</SelectItem>
                          <SelectItem value="O+">O+</SelectItem>
                          <SelectItem value="O-">O-</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="unitsNeeded"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Units Needed</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" max="10" {...field} />
                      </FormControl>
                      <FormDescription>
                        1 unit ≈ 350-450 ml of blood
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="urgency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Urgency Level</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select urgency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="critical">Critical (Within Hours)</SelectItem>
                          <SelectItem value="urgent">Urgent (Within 24 hours)</SelectItem>
                          <SelectItem value="standard">Standard (2-3 days)</SelectItem>
                          <SelectItem value="scheduled">Scheduled Procedure</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="hospital"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hospital/Medical Facility</FormLabel>
                    <FormControl>
                      <Input placeholder="City General Hospital" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Subscription Options */}
              <div className="bg-gray-50 p-4 rounded-md border">
                <FormField
                  control={form.control}
                  name="isRecurring"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 mb-4">
                      <FormControl>
                        <Checkbox 
                          checked={field.value} 
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>This is a recurring blood need</FormLabel>
                        <FormDescription>
                          For patients who need regular transfusions (thalassemia, hemophilia, etc.)
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                {isRecurring && (
                  <FormField
                    control={form.control}
                    name="subscriptionFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subscription Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="quarterly">Quarterly (Every 3 months)</SelectItem>
                            <SelectItem value="semi-annual">Semi-Annually (Every 6 months)</SelectItem>
                            <SelectItem value="custom">Custom (Specify in additional info)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          We'll organize regular donations according to this schedule
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <FormField
                control={form.control}
                name="additionalInfo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Information</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={isRecurring 
                          ? "Any details about the recurring blood need, specific dates, or special requirements..."
                          : "Any additional details that might be relevant..."}
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full bg-blood hover:bg-blood-hover">
                Submit Blood Request
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="text-sm text-gray-500 border-t pt-4">
          <p>
            All requests are verified before being sent to potential donors. For emergency situations,
            please contact your local hospital directly.
          </p>
        </CardFooter>
      </Card>

      {/* AI Matching Load State */}
      {isAiLoading && (
        <Card className="shadow-md border border-red-100 bg-red-50/20 overflow-hidden animate-pulse">
          <CardHeader className="pb-3">
            <CardTitle className="text-xl text-blood font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blood animate-spin" />
              AI Matching Engine
            </CardTitle>
            <CardDescription>Calculating compatibility rules and outreach messaging...</CardDescription>
          </CardHeader>
          <CardContent className="h-32 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-blood" />
          </CardContent>
        </Card>
      )}

      {/* AI Matching Result Card */}
      {aiResult && !isAiLoading && (
        <Card className="shadow-md border-2 border-blood bg-gradient-to-br from-red-50/50 to-white overflow-hidden">
          <CardHeader className="pb-3 border-b bg-red-50/30">
            <div className="flex justify-between items-center">
              <CardTitle className="text-xl text-blood font-semibold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blood fill-red-100 animate-bounce" />
                AI Donor-Recipient Matching
              </CardTitle>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-red-100 text-blood">
                Match Results
              </span>
            </div>
            <CardDescription>Optimal donor compatibility matches and suggested communication</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                <Info className="h-4 w-4 text-blood" />
                Compatible Donors to Contact
              </h4>
              <div className="flex flex-wrap gap-2">
                {aiResult.compatibleTypes.map((t) => (
                  <span 
                    key={t} 
                    className={`text-sm font-bold px-3 py-1 rounded-full border shadow-sm ${
                      t === "O-" 
                        ? "bg-red-600 text-white border-red-700" 
                        : "bg-white text-blood border-red-200"
                    }`}
                  >
                    {t} {t === "O-" && " (Universal Donor)"}
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                * Based on standard ABO/Rh compatibility. O- is the universal donor, and AB+ is the universal recipient.
              </p>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-sm font-semibold text-gray-700">Suggested Outreach Message</h4>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="h-8 border-red-200 text-blood hover:bg-red-50"
                  onClick={() => handleCopy(aiResult.outreachMessage)}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1" /> Copy Message
                    </>
                  )}
                </Button>
              </div>
              <pre className="text-xs md:text-sm text-gray-600 bg-gray-50 p-4 rounded-lg border font-sans whitespace-pre-wrap leading-relaxed shadow-inner">
                {aiResult.outreachMessage}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RequestBloodForm;
