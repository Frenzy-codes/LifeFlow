import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Search, Phone, Mail, PhoneCall, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface DonorWithProfile {
  id: string;
  user_id: string;
  blood_type: string;
  city: string;
  state: string;
  is_available: boolean;
  last_donation_date: string | null;
  donation_count: number;
  contact_email: string | null;
  contact_phone: string | null;
  created_at: string;
  profiles: {
    full_name: string | null;
  } | null;
}

const FALLBACK_DONORS: DonorWithProfile[] = [
  {
    id: "fb-1",
    user_id: "u-1",
    blood_type: "O+",
    city: "Mumbai",
    state: "Maharashtra",
    is_available: true,
    last_donation_date: "2026-03-09",
    donation_count: 12,
    contact_email: "rajesh@example.com",
    contact_phone: "9876543210",
    created_at: new Date().toISOString(),
    profiles: { full_name: "Rajesh Kumar" }
  },
  {
    id: "fb-2",
    user_id: "u-2",
    blood_type: "AB-",
    city: "Delhi",
    state: "NCR",
    is_available: true,
    last_donation_date: "2025-12-09",
    donation_count: 8,
    contact_email: "priya@example.com",
    contact_phone: "9876543211",
    created_at: new Date().toISOString(),
    profiles: { full_name: "Priya Sharma" }
  },
  {
    id: "fb-3",
    user_id: "u-3",
    blood_type: "A+",
    city: "Ahmedabad",
    state: "Gujarat",
    is_available: false,
    last_donation_date: "2026-05-09",
    donation_count: 20,
    contact_email: "amit@example.com",
    contact_phone: "9876543212",
    created_at: new Date().toISOString(),
    profiles: { full_name: "Amit Patel" }
  },
  {
    id: "fb-4",
    user_id: "u-4",
    blood_type: "B+",
    city: "Bangalore",
    state: "Karnataka",
    is_available: true,
    last_donation_date: "2026-04-09",
    donation_count: 15,
    contact_email: "sunita@example.com",
    contact_phone: "9876543213",
    created_at: new Date().toISOString(),
    profiles: { full_name: "Sunita Reddy" }
  },
  {
    id: "fb-5",
    user_id: "u-5",
    blood_type: "O-",
    city: "Chennai",
    state: "Tamil Nadu",
    is_available: true,
    last_donation_date: "2025-06-09",
    donation_count: 5,
    contact_email: "karthik@example.com",
    contact_phone: "9876543214",
    created_at: new Date().toISOString(),
    profiles: { full_name: "Karthik Iyer" }
  },
  {
    id: "fb-6",
    user_id: "u-6",
    blood_type: "A-",
    city: "Pune",
    state: "Maharashtra",
    is_available: true,
    last_donation_date: "2026-02-09",
    donation_count: 10,
    contact_email: "ananya@example.com",
    contact_phone: "9876543215",
    created_at: new Date().toISOString(),
    profiles: { full_name: "Ananya Desai" }
  }
];

const Donors = () => {
  const [bloodType, setBloodType] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  const [selectedDonor, setSelectedDonor] = useState<DonorWithProfile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Debounce location input
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchLocation(locationInput);
    }, 300);

    return () => clearTimeout(handler);
  }, [locationInput]);

  // Fetch donors from Supabase
  const { data: dbDonors, isLoading, isError } = useQuery({
    queryKey: ["donors", bloodType, searchLocation],
    queryFn: async () => {
      let query = supabase
        .from("donors")
        .select("*, profiles:user_id(full_name)");

      if (bloodType) {
        query = query.eq("blood_type", bloodType);
      }

      if (searchLocation) {
        query = query.or(`city.ilike.%${searchLocation}%,state.ilike.%${searchLocation}%`);
      }

      const { data, error } = await query;
      if (error) {
        console.error("Error fetching donors from Supabase:", error);
        throw error;
      }
      return data as unknown as DonorWithProfile[];
    },
    retry: 1
  });

  const handleSearchClick = () => {
    setSearchLocation(locationInput);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearchClick();
    }
  };

  const handleContactClick = (donor: DonorWithProfile) => {
    setSelectedDonor(donor);
    setIsModalOpen(true);
  };

  // Determine which donors list to use
  const donors = dbDonors || FALLBACK_DONORS;

  // If we're using fallback because database is empty or offline, we filter manually
  const filteredDonors = dbDonors ? dbDonors : FALLBACK_DONORS.filter(donor => {
    const matchesBlood = !bloodType || donor.blood_type === bloodType;
    const matchesLocation = !searchLocation || 
      donor.city.toLowerCase().includes(searchLocation.toLowerCase()) ||
      donor.state.toLowerCase().includes(searchLocation.toLowerCase());
    return matchesBlood && matchesLocation;
  });

  const renderSkeletons = () => {
    return Array.from({ length: 6 }).map((_, idx) => (
      <Card key={idx} className="shadow-md p-6 space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-8 w-12 rounded-full" />
        </div>
        <Skeleton className="h-4 w-48" />
        <div className="space-y-2 pt-2">
          <div className="flex justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="h-4 w-24" /></div>
          <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-8" /></div>
          <div className="flex justify-between"><Skeleton className="h-4 w-16" /><Skeleton className="h-4 w-16" /></div>
        </div>
        <Skeleton className="h-9 w-full mt-4" />
      </Card>
    ));
  };

  return (
    <div className="py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900">Find Blood Donors</h1>
          <p className="mt-4 text-xl text-gray-500">
            Search for compatible donors in your area
          </p>
        </div>
        
        <Card className="shadow-md mb-8">
          <CardHeader>
            <CardTitle className="text-2xl text-blood font-semibold">Search Donors</CardTitle>
            <CardDescription>Filter by blood type and location</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Select value={bloodType} onValueChange={setBloodType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select blood type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all-types">All Blood Types</SelectItem>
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
              <div className="flex-1">
                <Input 
                  placeholder="Enter city or state (e.g. Pune, Maharashtra)" 
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>
              <Button className="bg-blood hover:bg-blood-hover" onClick={handleSearchClick}>
                <Search className="h-4 w-4 mr-2" /> Search
              </Button>
            </div>
            {isError && (
              <p className="text-xs text-amber-600 mt-2">
                Note: Remote database is currently unreachable. Showing local fallback results.
              </p>
            )}
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            renderSkeletons()
          ) : filteredDonors.length > 0 ? (
            filteredDonors.map((donor) => (
              <Card key={donor.id} className={`shadow-md hover:shadow-lg transition-all ${!donor.is_available && 'opacity-60'}`}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-xl font-semibold">
                      {donor.profiles?.full_name || "Registered Donor"}
                    </CardTitle>
                    <span className="text-lg font-bold px-3 py-1 bg-red-100 text-blood rounded-full">
                      {donor.blood_type}
                    </span>
                  </div>
                  <CardDescription>{donor.city}, {donor.state}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Last Donation:</span>
                      <span className="font-medium">
                        {donor.last_donation_date ? new Date(donor.last_donation_date).toLocaleDateString() : "Never"}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total Donations:</span>
                      <span className="font-medium">{donor.donation_count}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Status:</span>
                      <span className={`font-medium ${donor.is_available ? 'text-green-600' : 'text-red-600'}`}>
                        {donor.is_available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                    <Button 
                      className="w-full mt-4 bg-blood hover:bg-blood-hover" 
                      variant={donor.is_available ? "default" : "outline"}
                      disabled={!donor.is_available}
                      onClick={() => handleContactClick(donor)}
                    >
                      {donor.is_available ? 'Contact Donor' : 'Currently Unavailable'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-8">
              <h3 className="text-xl font-medium text-gray-700">No donors match your search criteria</h3>
              <p className="text-gray-500 mt-2">Try adjusting your filters or search for a different blood type</p>
            </div>
          )}
        </div>
      </div>

      {/* Contact Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-blood font-semibold flex items-center">
              <Phone className="h-5 w-5 mr-2" /> Contact Donor
            </DialogTitle>
            <DialogDescription>
              Reach out to request blood donation support.
            </DialogDescription>
          </DialogHeader>
          {selectedDonor && (
            <div className="py-4 space-y-4">
              <div className="border-b pb-3">
                <p className="text-lg font-bold text-gray-800">{selectedDonor.profiles?.full_name || "Registered Donor"}</p>
                <p className="text-sm text-gray-500">{selectedDonor.city}, {selectedDonor.state}</p>
              </div>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 text-sm text-gray-700 bg-gray-50 p-2.5 rounded border">
                  <Mail className="h-4 w-4 text-blood" />
                  <div>
                    <span className="font-semibold block text-[10px] text-gray-400 uppercase">Email</span>
                    <a href={`mailto:${selectedDonor.contact_email}`} className="text-blood underline font-medium break-all">
                      {selectedDonor.contact_email || "Not provided"}
                    </a>
                  </div>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-700 bg-gray-50 p-2.5 rounded border">
                  <PhoneCall className="h-4 w-4 text-blood" />
                  <div>
                    <span className="font-semibold block text-[10px] text-gray-400 uppercase">Phone</span>
                    <a href={`tel:${selectedDonor.contact_phone}`} className="text-blood underline font-medium">
                      {selectedDonor.contact_phone || "Not provided"}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button className="w-full bg-blood hover:bg-blood-hover" onClick={() => setIsModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Donors;
