import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { Award, Calendar, Droplet, Heart, ShieldCheck, MapPin, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface PastAppointment {
  id: string;
  date: string;
  time: string;
  location: string;
  status: string;
}

const Profile = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [medicalInfo, setMedicalInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  // Donor settings states
  const [isDonor, setIsDonor] = useState(false);
  const [donorCity, setDonorCity] = useState("");
  const [donorState, setDonorState] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [donorAvailable, setDonorAvailable] = useState(true);
  const [donationCount, setDonationCount] = useState(0);
  const [lastDonationDate, setLastDonationDate] = useState<string | null>(null);
  const [donorRecordId, setDonorRecordId] = useState<string | null>(null);

  // Past appointments timeline state
  const [pastAppointments, setPastAppointments] = useState<PastAppointment[]>([]);
  
  interface HostedCamp {
    id: string;
    name: string;
    organizer: string;
    location: string;
    date: string;
    start_time: string;
    end_time: string;
    status: string;
    user_id?: string;
  }
  const [hostedCamps, setHostedCamps] = useState<HostedCamp[]>([]);

  const fetchProfile = useCallback(async () => {
    try {
      setProfileLoading(true);
      console.log("Fetching profile for user ID:", user?.id);
      
      let profileData = null;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user?.id)
          .single();

        if (error) throw error;
        profileData = data;
      } catch (err) {
        console.warn("Failed to fetch profile from Supabase, checking localStorage:", err);
      }

      // Check local storage fallback for user profile
      const profileKey = `local_user_profile_${user?.id}`;
      const localProfileRaw = localStorage.getItem(profileKey);
      if (localProfileRaw) {
        try {
          const localProfile = JSON.parse(localProfileRaw);
          if (localProfile && typeof localProfile === 'object') {
            profileData = { ...profileData, ...localProfile };
          }
        } catch (e) {
          console.error("Error parsing local profile:", e);
        }
      }

      if (profileData) {
        setFullName(profileData.full_name || "");
        setPhoneNumber(profileData.phone_number || "");
        setDateOfBirth(profileData.date_of_birth ? profileData.date_of_birth.toString() : "");
        setBloodType(profileData.blood_type || "");
        setEmergencyContact(profileData.emergency_contact || "");
        setEmergencyContactName(profileData.emergency_contact_name || "");
        setWeight(profileData.weight || "");
        setHeight(profileData.height || "");
        setMedicalInfo(profileData.medical_info || "");
        
        // Cache to local storage
        localStorage.setItem(profileKey, JSON.stringify(profileData));
      }

      // Fetch donor opt-in record
      let donorDataObj = null;
      try {
        const { data: donorData, error: donorError } = await supabase
          .from("donors")
          .select("*")
          .eq("user_id", user?.id)
          .maybeSingle();

        if (donorError) throw donorError;
        donorDataObj = donorData;
      } catch (err) {
        console.warn("Error fetching donor profile from Supabase, looking in localStorage:", err);
      }

      // Check local storage fallback for donor opt-in
      const donorKey = `local_donor_profile_${user?.id}`;
      const localDonorRaw = localStorage.getItem(donorKey);
      if (localDonorRaw) {
        try {
          const localDonor = JSON.parse(localDonorRaw);
          if (localDonor && typeof localDonor === 'object') {
            if (!donorDataObj || (localDonor.donation_count > (donorDataObj.donation_count || 0))) {
              donorDataObj = {
                ...donorDataObj,
                ...localDonor,
                id: donorDataObj?.id || localDonor.id
              };
            }
          }
        } catch (e) {
          console.error("Error parsing local donor profile:", e);
        }
      }

      if (donorDataObj) {
        setIsDonor(true);
        setDonorRecordId(donorDataObj.id);
        setDonorCity(donorDataObj.city || "");
        setDonorState(donorDataObj.state || "");
        setContactEmail(donorDataObj.contact_email || user?.email || "");
        setContactPhone(donorDataObj.contact_phone || profileData?.phone_number || "");
        setDonorAvailable(donorDataObj.is_available);
        setDonationCount(donorDataObj.donation_count);
        setLastDonationDate(donorDataObj.last_donation_date);

        // Cache back to local storage
        localStorage.setItem(donorKey, JSON.stringify(donorDataObj));
      } else {
        setIsDonor(false);
        setContactEmail(user?.email || "");
        setContactPhone(profileData?.phone_number || "");
      }

      // Fetch past appointments (prior to today) with localStorage backup
      let apptsData: PastAppointment[] = [];
      try {
        const { data: fetchAppts, error: apptsError } = await supabase
          .from("appointments")
          .select("*")
          .eq("user_id", user?.id);

        if (apptsError) throw apptsError;
        apptsData = (fetchAppts as unknown as PastAppointment[]) || [];
      } catch (apptsError) {
        console.error("Error fetching appointments from Supabase:", apptsError);
      }

      const localApptsRaw = localStorage.getItem("scheduled_appointments");
      let localAppts: PastAppointment[] = [];
      if (localApptsRaw) {
        try {
          const parsed = JSON.parse(localApptsRaw);
          if (Array.isArray(parsed)) {
            localAppts = parsed.filter((appt: PastAppointment) => appt && appt.user_id === user?.id);
          }
        } catch (e) {
          console.error("Error parsing local appointments:", e);
        }
      }

      const mergedAppts = [...apptsData];
      if (Array.isArray(localAppts)) {
        localAppts.forEach((la: PastAppointment) => {
          if (la && !mergedAppts.some((ma) => ma.id === la.id)) {
            mergedAppts.push(la);
          }
        });
      }

      const todayStr = format(new Date(), "yyyy-MM-dd");
      const past = mergedAppts
        .filter((appt) => appt && appt.date && appt.date < todayStr)
        .sort((a, b) => {
          if (!a || !a.date) return 1;
          if (!b || !b.date) return -1;
          const timeA = new Date(a.date).getTime();
          const timeB = new Date(b.date).getTime();
          const validA = !isNaN(timeA);
          const validB = !isNaN(timeB);
          if (!validA && !validB) return 0;
          if (!validA) return 1;
          if (!validB) return -1;
          return timeB - timeA;
        });
      setPastAppointments(past);

      // Fetch hosted camps
      let supabaseCamps: HostedCamp[] = [];
      try {
        const { data: campsData, error: campsError } = await supabase
          .from("blood_donation_camps")
          .select("*")
          .eq("user_id", user?.id);
        
        if (campsError) throw campsError;
        supabaseCamps = (campsData as unknown as HostedCamp[]) || [];
      } catch (campsError) {
        console.error("Error fetching camps from Supabase:", campsError);
      }

      const localCampsRaw = localStorage.getItem("hosted_camps");
      let localCamps: HostedCamp[] = [];
      if (localCampsRaw) {
        try {
          const parsed = JSON.parse(localCampsRaw);
          if (Array.isArray(parsed)) {
            localCamps = parsed.filter((camp: HostedCamp) => camp && camp.user_id === user?.id);
          }
        } catch (e) {
          console.error("Error parsing local camps:", e);
        }
      }

      const mergedCamps = [...supabaseCamps];
      if (Array.isArray(localCamps)) {
        localCamps.forEach((lc: HostedCamp) => {
          if (lc && !mergedCamps.some((sc) => sc.id === lc.id)) {
            mergedCamps.push(lc);
          }
        });
      }
      setHostedCamps(mergedCamps);
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to load profile data");
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user && !isLoading) {
      navigate("/login");
      return;
    }
    
    if (user) {
      fetchProfile();
    }
  }, [user, isLoading, navigate, fetchProfile]);

  const updateProfile = async () => {
    try {
      setLoading(true);
      
      const profileDataPayload = {
        full_name: fullName,
        phone_number: phoneNumber,
        date_of_birth: dateOfBirth || null,
        blood_type: bloodType || null,
        emergency_contact: emergencyContact || null,
        emergency_contact_name: emergencyContactName || null,
        weight: weight || null,
        height: height || null,
        medical_info: medicalInfo || null,
        updated_at: new Date().toISOString()
      };

      try {
        const { error } = await supabase
          .from("profiles")
          .update(profileDataPayload)
          .eq("id", user?.id);

        if (error) throw error;
      } catch (dbError) {
        console.warn("Supabase profile update failed, saving to localStorage:", dbError);
        const profileKey = `local_user_profile_${user?.id}`;
        localStorage.setItem(profileKey, JSON.stringify(profileDataPayload));
        toast.info("Personal details saved locally (Offline Mode)");
      }

      // Handle donor settings table
      if (isDonor) {
        if (!bloodType) {
          toast.error("Please select a Blood Type under Personal Information first!");
          setLoading(false);
          return;
        }
        if (!donorCity.trim() || !donorState.trim()) {
          toast.error("Please enter City and State to register as a donor!");
          setLoading(false);
          return;
        }

        const donorPayload = {
          user_id: user!.id,
          blood_type: bloodType,
          city: donorCity,
          state: donorState,
          contact_email: contactEmail || user?.email || null,
          contact_phone: contactPhone || phoneNumber || null,
          is_available: donorAvailable,
          donation_count: donationCount,
          last_donation_date: lastDonationDate || null
        };

        try {
          const { error: donorError } = await supabase
            .from("donors")
            .upsert(
              donorRecordId 
                ? { id: donorRecordId, ...donorPayload } 
                : donorPayload
            );

          if (donorError) throw donorError;
        } catch (dbError) {
          console.warn("Supabase donor registration failed, saving to localStorage:", dbError);
          const donorKey = `local_donor_profile_${user!.id}`;
          const finalPayload = {
            id: donorRecordId || `local-donor-${Date.now()}`,
            ...donorPayload
          };
          localStorage.setItem(donorKey, JSON.stringify(finalPayload));
          toast.info("Donor registration saved locally (Offline Mode)");
        }
      } else {
        // If opted out, remove from donors list
        const donorKey = `local_donor_profile_${user!.id}`;
        localStorage.removeItem(donorKey);
        
        try {
          if (donorRecordId) {
            const { error: deleteError } = await supabase
              .from("donors")
              .delete()
              .eq("id", donorRecordId);
            if (deleteError) throw deleteError;
            setDonorRecordId(null);
          }
        } catch (dbError) {
          console.warn("Could not delete donor from Supabase (offline):", dbError);
          setDonorRecordId(null);
        }
      }
      
      toast.success("Profile updated successfully");
      fetchProfile();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const getNextEligibleDate = (lastDateStr: string | null) => {
    if (!lastDateStr) return "Eligible to donate now!";
    try {
      const lastDate = new Date(lastDateStr);
      const eligibleDate = new Date(lastDate);
      eligibleDate.setDate(lastDate.getDate() + 90);
      
      const today = new Date();
      if (eligibleDate <= today) {
        return "Eligible to donate now!";
      }
      return format(eligibleDate, "dd MMMM yyyy");
    } catch (e) {
      return "Eligible to donate now!";
    }
  };

  const formatAppointmentDate = (dateString: string | Date) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return String(dateString);
      return format(date, "dd MMMM yyyy");
    } catch (error) {
      console.error("Error formatting date:", error);
      return String(dateString);
    }
  };

  const badges = [
    {
      id: "first-drop",
      name: "First Drop",
      description: "Completed your first life-saving blood donation.",
      unlocked: donationCount >= 1,
      icon: "💧",
      requirement: "1 donation"
    },
    {
      id: "life-saver",
      name: "Life Saver",
      description: "Consistently helping those in need with multiple donations.",
      unlocked: donationCount >= 3,
      icon: "❤️",
      requirement: "3 donations"
    },
    {
      id: "hero",
      name: "LifeFlow Hero",
      description: "An exceptional donor standing tall for the community.",
      unlocked: donationCount >= 5,
      icon: "🏆",
      requirement: "5 donations"
    },
    {
      id: "universal-champion",
      name: "Universal Champion",
      description: "A rare universal donor (O-) with a proven track record of saving lives.",
      unlocked: donationCount >= 3 && bloodType === "O-",
      icon: "⭐",
      requirement: "3 donations & O- blood type"
    }
  ];

  if (isLoading || profileLoading) {
    return (
      <div className="py-12 flex justify-center items-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blood mx-auto"></div>
          <p className="text-gray-600 font-medium animate-pulse">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-12 bg-gray-50/50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900">My Profile</h1>
          <p className="mt-4 text-xl text-gray-500">
            Manage your personal details, donor preferences, and donation stats
          </p>
        </div>

        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8 bg-white border shadow-sm">
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="medical">Medical Info</TabsTrigger>
            <TabsTrigger value="donor">Donor Register</TabsTrigger>
            <TabsTrigger value="donations">My Donations</TabsTrigger>
          </TabsList>
          
          <TabsContent value="personal">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-2xl text-blood font-semibold">Personal Information</CardTitle>
                <CardDescription>Update your contact details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="John Doe"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <Input
                      id="phoneNumber"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="(123) 456-7890"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bloodType">Blood Type</Label>
                    <Select value={bloodType} onValueChange={setBloodType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select blood type" />
                      </SelectTrigger>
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
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={user?.email || ""} disabled className="bg-gray-100 cursor-not-allowed" />
                  <p className="text-sm text-gray-500">Email cannot be changed</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="emergencyContactName">Emergency Contact Name</Label>
                    <Input
                      id="emergencyContactName"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder="Jane Doe"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="emergencyContact">Emergency Contact Number</Label>
                    <Input
                      id="emergencyContact"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="(123) 456-7890"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full bg-blood hover:bg-blood-hover"
                  onClick={updateProfile}
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update Profile"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="medical">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-2xl text-blood font-semibold">Medical Information</CardTitle>
                <CardDescription>Update your health details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="weight">Weight (kg)</Label>
                    <Input
                      id="weight"
                      type="number"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="70"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="height">Height (cm)</Label>
                    <Input
                      id="height"
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="175"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="medicalInfo">Medical Information</Label>
                  <Textarea
                    id="medicalInfo"
                    value={medicalInfo}
                    onChange={(e) => setMedicalInfo(e.target.value)}
                    placeholder="Enter any relevant medical information, allergies, or conditions..."
                    rows={5}
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full bg-blood hover:bg-blood-hover"
                  onClick={updateProfile}
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update Profile"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Donor Settings Tab */}
          <TabsContent value="donor">
            <Card className="shadow-md border-red-100 bg-gradient-to-b from-red-50/10 to-white">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-2xl text-blood font-semibold flex items-center gap-1.5">
                      <Droplet className="h-6 w-6 text-blood fill-red-100" />
                      Become a Blood Donor
                    </CardTitle>
                    <CardDescription>Register or update your details in the public donor directory</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2 border p-2 bg-white rounded-lg shadow-sm">
                    <Label htmlFor="donor-opt-in" className="text-sm font-semibold text-gray-700 cursor-pointer">
                      Opt-in as Donor
                    </Label>
                    <Switch 
                      id="donor-opt-in" 
                      checked={isDonor} 
                      onCheckedChange={(checked) => {
                        setIsDonor(checked);
                        if (checked) {
                          setContactEmail(contactEmail || user?.email || "");
                          setContactPhone(contactPhone || phoneNumber || "");
                        }
                      }}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 pt-4 border-t">
                {isDonor ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="donorCity">City</Label>
                      <Input
                        id="donorCity"
                        value={donorCity}
                        onChange={(e) => setDonorCity(e.target.value)}
                        placeholder="e.g. Pune"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="donorState">State</Label>
                      <Input
                        id="donorState"
                        value={donorState}
                        onChange={(e) => setDonorState(e.target.value)}
                        placeholder="e.g. Maharashtra"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactEmail">Contact Email</Label>
                      <Input
                        id="contactEmail"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="email@example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactPhone">Contact Phone Number</Label>
                      <Input
                        id="contactPhone"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="Phone number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastDonation">Last Donation Date</Label>
                      <Input
                        id="lastDonation"
                        type="date"
                        value={lastDonationDate || ""}
                        onChange={(e) => setLastDonationDate(e.target.value || null)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="donationCount">Donation Count</Label>
                      <Input
                        id="donationCount"
                        type="number"
                        min="0"
                        value={donationCount}
                        onChange={(e) => setDonationCount(parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <div className="md:col-span-2 flex items-center space-x-3 bg-red-50/20 p-4 border border-red-100 rounded-lg">
                      <Switch 
                        id="donorAvailable" 
                        checked={donorAvailable} 
                        onCheckedChange={setDonorAvailable}
                      />
                      <div className="leading-tight">
                        <Label htmlFor="donorAvailable" className="font-semibold text-gray-800 cursor-pointer">
                          Available for Donation requests
                        </Label>
                        <p className="text-xs text-gray-500">Turn off to temporarily hide yourself from search requests.</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-10 space-y-3">
                    <Heart className="h-12 w-12 text-gray-300 mx-auto" />
                    <h3 className="font-semibold text-lg text-gray-700">You are not opted-in as a donor</h3>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto">
                      Toggle the switch in the header to register as a donor. Your profile will then appear on the Donors page, allowing hospitals and patients to request your matching blood type.
                    </p>
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full bg-blood hover:bg-blood-hover"
                  onClick={updateProfile}
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Save Donor Registration"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Donor Dashboard Tab */}
          <TabsContent value="donations">
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="shadow-md bg-gradient-to-br from-red-500 to-red-600 text-white relative overflow-hidden">
                  <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-15">
                    <Heart className="h-32 w-32" />
                  </div>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-red-100 font-medium flex items-center gap-1.5">
                      <Award className="h-4 w-4" />
                      Total Donations
                    </CardDescription>
                    <CardTitle className="text-4xl font-extrabold">{isDonor ? donationCount : 0}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-red-100 pt-2 border-t border-red-400/30">
                    Thank you for your valuable contribution!
                  </CardContent>
                </Card>

                <Card className="shadow-md bg-white text-gray-800 relative overflow-hidden border">
                  <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5 text-blood">
                    <Calendar className="h-32 w-32" />
                  </div>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-gray-500 font-medium flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-blood" />
                      Next Eligible Date
                    </CardDescription>
                    <CardTitle className="text-xl font-bold text-gray-850">
                      {isDonor ? getNextEligibleDate(lastDonationDate) : "Opt in as donor"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-gray-500 pt-2 border-t">
                    {isDonor && lastDonationDate 
                      ? `Last donation: ${new Date(lastDonationDate).toLocaleDateString()}` 
                      : "No donation history recorded."}
                  </CardContent>
                </Card>

                <Card className="shadow-md bg-gradient-to-br from-green-500 to-emerald-600 text-white relative overflow-hidden">
                  <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-15">
                    <ShieldCheck className="h-32 w-32" />
                  </div>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-green-100 font-medium flex items-center gap-1.5">
                      <Heart className="h-4 w-4" />
                      Lives Potential Saved
                    </CardDescription>
                    <CardTitle className="text-4xl font-extrabold">{isDonor ? donationCount * 3 : 0} lives</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-green-100 pt-2 border-t border-green-400/30">
                    * Estimated impact: 3 lives saved per red cell donation.
                  </CardContent>
                </Card>
              </div>

              {/* Dashboard Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Badges & Hosted Camps */}
                <div className="lg:col-span-1 space-y-6">
                  {/* Achievements & Badges */}
                  <Card className="shadow-md border border-red-100">
                    <CardHeader className="pb-3 bg-red-50/10">
                      <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                        <Award className="h-5 w-5 text-blood fill-red-50" />
                        Donor Achievements
                      </CardTitle>
                      <CardDescription>Earn badges by donating blood</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-1 gap-4">
                        {badges.map((badge) => (
                          <div 
                            key={badge.id} 
                            className={cn(
                              "flex items-start gap-3 p-3 rounded-xl border transition-all duration-300 relative overflow-hidden",
                              badge.unlocked 
                                ? "bg-gradient-to-br from-red-50/35 to-white border-red-200 shadow-sm ring-1 ring-red-100/50" 
                                : "bg-gray-50/40 border-gray-100 opacity-60"
                            )}
                          >
                            <div className={cn(
                              "text-2xl flex items-center justify-center h-10 w-10 rounded-full shrink-0 border",
                              badge.unlocked 
                                ? "bg-red-50 border-red-100 text-blood animate-pulse" 
                                : "bg-gray-100 text-gray-400 border-gray-250"
                            )}>
                              {badge.unlocked ? badge.icon : "🔒"}
                            </div>
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h4 className={cn("text-xs font-bold leading-none", badge.unlocked ? "text-gray-900" : "text-gray-400")}>
                                  {badge.name}
                                </h4>
                                {badge.unlocked && (
                                  <span className="text-[9px] font-semibold bg-green-50 text-green-700 border border-green-150 px-1 py-0.2 rounded">
                                    Unlocked
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-gray-500 leading-normal">{badge.description}</p>
                              <div className="text-[9px] font-semibold text-gray-400">
                                Target: {badge.requirement}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Hosted Camps */}
                  <Card className="shadow-md border border-gray-250">
                    <CardHeader className="pb-3 bg-gray-50/30">
                      <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-blood" />
                        My Hosted Camps
                      </CardTitle>
                      <CardDescription>Camps you have registered</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4 max-h-[350px] overflow-y-auto space-y-3">
                      {hostedCamps.length > 0 ? (
                        hostedCamps.map((camp) => (
                          <div key={camp.id} className="p-3 border rounded-lg hover:bg-red-50/10 transition-colors space-y-1.5 bg-white shadow-sm">
                            <div className="flex justify-between items-start gap-1">
                              <h4 className="font-bold text-xs text-gray-900 leading-tight truncate">{camp.name}</h4>
                              <span className={cn(
                                "text-[9px] font-bold px-1.5 py-0.5 rounded border capitalize shrink-0",
                                camp.status === "approved" 
                                  ? "bg-green-50 text-green-700 border-green-200" 
                                  : "bg-yellow-50 text-yellow-700 border-yellow-250"
                              )}>
                                {camp.status}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-500 flex items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0 text-gray-400" />
                              <span className="truncate">{camp.location}</span>
                            </p>
                            <p className="text-[9px] text-gray-400 flex justify-between">
                              <span>{camp.date}</span>
                              <span>{camp.start_time} - {camp.end_time}</span>
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-gray-400 border rounded-lg bg-gray-50/20 text-xs">
                          <p className="font-medium">No hosted camps yet</p>
                          <a href="/host-camp" className="text-blood underline hover:text-blood-hover font-semibold mt-1.5 inline-block">
                            Host a camp now
                          </a>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column: Donation Timeline */}
                <div className="lg:col-span-2">
                  <Card className="shadow-md">
                    <CardHeader>
                      <CardTitle className="text-xl font-semibold text-gray-800">My Donation History & Appointments</CardTitle>
                      <CardDescription>A timeline of your past completed appointments and donations</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {pastAppointments.length > 0 ? (
                        <div className="relative border-l-2 border-red-200 ml-3.5 space-y-6 py-2">
                          {pastAppointments.map((appt) => (
                            <div key={appt.id} className="relative pl-6">
                              {/* Timeline dot */}
                              <div className="absolute -left-1.5 top-1.5 bg-blood h-3.5 w-3.5 rounded-full border-2 border-white shadow-sm"></div>
                              
                              <div className="bg-white p-4 rounded-lg border shadow-sm space-y-2 hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-center">
                                  <h4 className="font-semibold text-gray-800 text-sm md:text-base">{appt.location}</h4>
                                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-800">
                                    {appt.status}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500 space-y-1">
                                  <div className="flex items-center">
                                    <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                    {formatAppointmentDate(appt.date)}
                                  </div>
                                  <div className="flex items-center">
                                    <Clock className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                    {appt.time}
                                  </div>
                                  <div className="flex items-center">
                                    <MapPin className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                    {appt.location}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12 text-gray-500 border rounded-lg bg-gray-50/20">
                          <p className="font-medium">No past donation history found</p>
                          <p className="text-xs text-gray-400 mt-1">Once you complete a scheduled appointment, it will appear here in your dashboard history.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Profile;
