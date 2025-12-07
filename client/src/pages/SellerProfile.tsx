// src/pages/SellerProfile.tsx
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";

type SellerProfileForm = {
  businessName: string;
  taxId: string;
  country: string;
  address: string;
  phone: string;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export default function SellerProfile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<SellerProfileForm>({
    businessName: "",
    taxId: "",
    country: "",
    address: "",
    phone: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    try {
      setLoading(true);
      const { data } = await axios.get<SellerProfileForm>(`${API_BASE}/profile/seller`);
      setProfile({
        businessName: data.businessName || "",
        taxId: data.taxId || "",
        country: data.country || "",
        address: data.address || "",
        phone: data.phone || "",
      });
    } catch (err) {
      console.error("Failed to fetch seller profile:", err);
      toast.error("Failed to load seller profile");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile.businessName.trim()) {
      toast.error("Business name is required");
      return;
    }
    try {
      setSaving(true);
      await axios.put(`${API_BASE}/profile/seller`, profile);
      toast.success("Seller profile updated successfully!");
    } catch (err) {
      console.error("Failed to update seller profile:", err);
      toast.error("Failed to update seller profile");
    } finally {
      setSaving(false);
    }
  }

  function handleInputChange<K extends keyof SellerProfileForm>(field: K, value: string) {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-green-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center animate-pulse">
            <svg className="w-10 h-10 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading Profile</h2>
          <p className="text-gray-600">Fetching your seller profile information...</p>
          <div className="mt-6 w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full animate-pulse"></div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Dynamic Background - Green + Dark Theme */}
      <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black">
        <div className="absolute inset-0 bg-gradient-to-t from-transparent via-green-900/10 to-transparent"></div>
        {/* Floating orbs - Green theme */}
        <div className="absolute top-20 left-20 w-96 h-96 rounded-full blur-3xl opacity-15 animate-pulse" style={{ backgroundColor: '#00D4AA' }}></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full blur-3xl opacity-10 animate-pulse" style={{ backgroundColor: '#00D4AA', animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl opacity-5" style={{ backgroundColor: '#00D4AA' }}></div>
      </div>

      {/* Header Section */}
      <div className="relative z-10 pt-8 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="flex items-center gap-3 mb-8 justify-center">
              <div className="w-16 h-16 rounded-3xl flex items-center justify-center" style={{ backgroundColor: 'rgba(0, 212, 170, 0.15)', border: '2px solid rgba(0, 212, 170, 0.3)' }}>
                <svg className="w-8 h-8" style={{ color: '#00D4AA' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-white mb-8 tracking-tight">
              Your Business
              <br />
              <span className="bg-gradient-to-r from-green-400 via-green-300 to-green-500 bg-clip-text text-transparent">
                Identity
              </span>
            </h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto leading-relaxed mb-8">
              Shape how the world sees your business. Every detail matters when building trust with your clients.
            </p>

            {/* Progress Indicator */}
            <div className="flex items-center justify-center gap-2 mb-12">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-300">Account</span>
              </div>
              <div className="w-12 h-0.5 bg-green-500/30 mx-2"></div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-green-500/30 flex items-center justify-center">
                  <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-green-400">Business Profile</span>
              </div>
              <div className="w-12 h-0.5 bg-gray-600 mx-2"></div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-gray-600 flex items-center justify-center">
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-gray-500">Complete</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Vertical Flow */}
      <div className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-16">

            {/* Section 1: Account Overview */}
            <div className="relative">
              <div className="absolute -left-8 top-0 w-1 h-full bg-gradient-to-b from-green-500 to-transparent opacity-30"></div>
              <div className="pl-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center shadow-lg">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-1">Account Overview</h2>
                    <p className="text-gray-300">Your current account status and information</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                    <div className="text-sm text-gray-300 mb-2">Email Address</div>
                    <div className="font-semibold text-white break-all">{user?.email}</div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                    <div className="text-sm text-gray-300 mb-2">Account Type</div>
                    <div className="font-semibold text-white flex items-center gap-2">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${user?.authType === 'wallet'
                        ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                        : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}>
                        {user?.authType === 'wallet' ? (
                          <>
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            Web3 Wallet
                          </>
                        ) : (
                          <>
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                            </svg>
                            Email Account
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                    <div className="text-sm text-gray-300 mb-2">Creator Type</div>
                    <div className="font-semibold text-white">
                      {(user as any)?.creator_type || "Not specified"}
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-4 rounded-2xl bg-green-500/10 border border-green-500/20">
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span className="text-sm font-medium text-green-300">Secured by Request Network Protocol</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Business Information Form */}
            <div className="relative">
              <div className="absolute -left-8 top-0 w-1 h-full bg-gradient-to-b from-green-500 via-green-500/50 to-transparent opacity-30"></div>
              <div className="pl-8">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-1">Business Information</h2>
                    <p className="text-gray-300">Tell us about your business - this appears on every invoice</p>
                  </div>
                </div>

                <form onSubmit={handleSave} className="space-y-8">
                  {/* Business Name - Hero Field */}
                  <div className="relative">
                    <label className="block text-lg font-bold text-white mb-4">
                      What's your business name? <span className="text-red-400">*</span>
                    </label>
                    <div className="relative group">
                      <input
                        type="text"
                        value={profile.businessName}
                        onChange={(e) => handleInputChange("businessName", e.target.value)}
                        required
                        className="w-full p-6 text-xl font-semibold rounded-2xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 transition-all duration-300"
                        placeholder="Your Amazing Business Name"
                      />
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-green-500/20 to-blue-500/20 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 -z-10 blur-xl"></div>
                    </div>
                  </div>

                  {/* Two Column Layout for Secondary Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-gray-300">
                        Tax ID / VAT Number
                      </label>
                      <input
                        type="text"
                        value={profile.taxId}
                        onChange={(e) => handleInputChange("taxId", e.target.value)}
                        className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 transition-all duration-200"
                        placeholder="Tax ID or VAT Number"
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-gray-300">
                        Country
                      </label>
                      <input
                        type="text"
                        value={profile.country}
                        onChange={(e) => handleInputChange("country", e.target.value)}
                        className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 transition-all duration-200"
                        placeholder="United States"
                      />
                    </div>
                  </div>

                  {/* Full Width Fields */}
                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-300">
                      Business Address
                    </label>
                    <textarea
                      rows={4}
                      value={profile.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 resize-none transition-all duration-200"
                      placeholder="123 Business Street&#10;Suite 100&#10;City, State 12345"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-300">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      className="w-full p-4 rounded-xl border-2 border-white/20 focus:border-green-500 focus:ring-0 bg-white/10 backdrop-blur-md text-white placeholder-gray-400 transition-all duration-200"
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-4 pt-8">
                    <button
                      type="button"
                      onClick={fetchProfile}
                      disabled={saving}
                      className="flex-1 p-4 rounded-xl border-2 border-white/20 text-gray-300 font-medium hover:border-white/40 hover:bg-white/10 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Reset Changes
                    </button>
                    <button
                      type="submit"
                      disabled={saving || !profile.businessName.trim()}
                      className="flex-1 p-4 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                    >
                      {saving ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Saving Your Profile...
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Save Business Profile
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Section 3: Success Preview */}
            <div className="relative">
              <div className="absolute -left-8 top-0 w-1 h-24 bg-gradient-to-b from-green-500/50 to-transparent opacity-30"></div>
              <div className="pl-8">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">Ready to Create Professional Invoices</h3>
                  <p className="text-gray-300 mb-6">Your business profile will make every invoice look professional and trustworthy</p>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20">
                    <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span className="text-sm font-medium text-green-300">Powered by Request Network</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}