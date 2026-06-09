-- Database Setup script for LifeFlow
-- Copy and run this script in your Supabase SQL Editor to set up all tables, triggers, and RLS policies.

-- -------------------------------------------------------------
-- 1. Create profiles table (User Profiles linked to Supabase Auth)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    phone_number TEXT,
    date_of_birth DATE,
    blood_type TEXT,
    emergency_contact TEXT,
    emergency_contact_name TEXT,
    weight TEXT,
    height TEXT,
    medical_info TEXT,
    email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow public read access to profiles (needed to search donors and match users)
CREATE POLICY "Allow public read access to profiles" ON public.profiles
    FOR SELECT USING (true);

-- Allow users to update their own profile
CREATE POLICY "Allow users to update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Allow users to insert their own profile
CREATE POLICY "Allow users to insert their own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- -------------------------------------------------------------
-- 2. Trigger to automatically create a profile when a new user signs up
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, phone_number, email)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'fullName'),
        COALESCE(new.raw_user_meta_data->>'phone_number', new.raw_user_meta_data->>'phone'),
        new.email
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -------------------------------------------------------------
-- 3. Create donors table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.donors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    blood_type TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    is_available BOOLEAN DEFAULT TRUE NOT NULL,
    last_donation_date DATE,
    donation_count INT DEFAULT 0 NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id)
);

-- Enable RLS on donors
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;

-- Policies for donors
CREATE POLICY "Allow public read access to donors" ON public.donors
    FOR SELECT USING (true);

CREATE POLICY "Allow users to insert their own donor profile" ON public.donors
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to update their own donor profile" ON public.donors
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow users to delete their own donor profile" ON public.donors
    FOR DELETE USING (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 4. Create appointments table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time TEXT NOT NULL,
    location TEXT NOT NULL,
    status TEXT DEFAULT 'Confirmed' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on appointments
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Policies for appointments
CREATE POLICY "Allow users to access their own appointments" ON public.appointments
    FOR ALL USING (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 5. Create blood_donation_camps table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blood_donation_camps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    organizer TEXT NOT NULL,
    location TEXT NOT NULL,
    date DATE NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on blood_donation_camps
ALTER TABLE public.blood_donation_camps ENABLE ROW LEVEL SECURITY;

-- Policies for blood_donation_camps
CREATE POLICY "Allow public read access to camps" ON public.blood_donation_camps
    FOR SELECT USING (true);

CREATE POLICY "Allow users to manage their own camps" ON public.blood_donation_camps
    FOR ALL USING (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 6. Create blood_requests table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blood_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    blood_type TEXT NOT NULL,
    units_needed INT NOT NULL,
    hospital TEXT NOT NULL,
    urgency TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    additional_info TEXT,
    status TEXT DEFAULT 'pending' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on blood_requests
ALTER TABLE public.blood_requests ENABLE ROW LEVEL SECURITY;

-- Policies for blood_requests
CREATE POLICY "Allow public read access to requests" ON public.blood_requests
    FOR SELECT USING (true);

CREATE POLICY "Allow users to manage their own requests" ON public.blood_requests
    FOR ALL USING (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 7. Create feedback table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    category TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on feedback
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Policies for feedback
CREATE POLICY "Allow public insert access to feedback" ON public.feedback
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow users to view their own feedback" ON public.feedback
    FOR SELECT USING (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 8. Create blood_inventory table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blood_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blood_type TEXT UNIQUE NOT NULL,
    units_available INT DEFAULT 0 NOT NULL,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on blood_inventory
ALTER TABLE public.blood_inventory ENABLE ROW LEVEL SECURITY;

-- Policies for blood_inventory
CREATE POLICY "Allow public read access to blood_inventory" ON public.blood_inventory
    FOR SELECT USING (true);

CREATE POLICY "Allow authenticated users to update blood_inventory" ON public.blood_inventory
    FOR ALL USING (auth.role() = 'authenticated');

-- Seed blood_inventory with the 8 blood types
INSERT INTO public.blood_inventory (blood_type, units_available, last_updated)
VALUES 
    ('A+', 78, now()),
    ('A-', 45, now()),
    ('B+', 56, now()),
    ('B-', 23, now()),
    ('AB+', 12, now()),
    ('AB-', 8, now()),
    ('O+', 34, now()),
    ('O-', 12, now())
ON CONFLICT (blood_type) DO NOTHING;

-- -------------------------------------------------------------
-- 9. Create testimonials table
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.testimonials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    avatar_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on testimonials
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- Policies for testimonials
CREATE POLICY "Allow public read access to testimonials" ON public.testimonials
    FOR SELECT USING (true);

-- Seed testimonials table with mock data
INSERT INTO public.testimonials (quote, name, role, avatar_url)
VALUES 
    ('Donating blood is one of the most rewarding things I''ve ever done. It takes just an hour of my time but can save someone''s life.', 'Sarah Johnson', 'Regular Donor', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&h=256&q=80'),
    ('After my accident, I needed multiple blood transfusions. I''m alive today because strangers decided to donate blood. Now I donate regularly to give back.', 'Michael Chen', 'Recipient & Donor', 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&h=256&q=80'),
    ('LifeFlow made it incredibly easy to find blood donation centers near me and schedule appointments at times that work for my busy schedule.', 'Priya Patel', 'First-time Donor', 'https://images.unsplash.com/photo-1546961329-78bef0414d7c?ixlib=rb-1.2.1&auto=format&fit=crop&w=256&h=256&q=80')
ON CONFLICT DO NOTHING;
