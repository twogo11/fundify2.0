"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SignedIn, SignedOut, RedirectToSignIn, useUser } from "@clerk/nextjs";
import { ArrowLeft, Heart, CreditCard, Lock, ShieldCheck, Zap, X } from "lucide-react";
import { toast } from "sonner";

// Монгол төгрөгт тохирсон хандивын дүнгүүд
const PRESET_AMOUNTS = [5000, 10000, 20000, 50000, 100000, 200000];

export default function DonatePage() {
  const { user } = useUser();
  const router = useRouter();
  const params = useParams();
  const fundraiserId = params.id as string;

  const [fundraiser, setFundraiser] = useState<any>(null);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [tipPercentage, setTipPercentage] = useState<number>(10);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  
  // Төлбөрийн модалын төлөв
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    fetchFundraiser();
  }, [fundraiserId]);

  const fetchFundraiser = async () => {
    try {
      const response = await fetch(`/api/fundraisers/${fundraiserId}`);
      if (response.ok) {
        const data = await response.json();
        setFundraiser(data.fundraiser);
      }
    } catch (error) {
      console.error("Алдаа гарлаа:", error);
    }
  };

  const getDonationAmount = (): number => {
    if (selectedAmount) return selectedAmount;
    const custom = parseFloat(customAmount);
    return isNaN(custom) ? 0 : custom;
  };

  const getTipAmount = (): number => {
    const donation = getDonationAmount();
    return donation * (tipPercentage / 100);
  };

  const getTotalAmount = (): number => {
    return getDonationAmount() + getTipAmount();
  };

  const handlePresetClick = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount("");
  };

  const handleCustomAmountChange = (value: string) => {
    setSelectedAmount(null);
    setCustomAmount(value);
  };

  // 1. "Хандив өгөх" товч дээр дарахад модал нээнэ
  const handleDonate = () => {
    const donationAmount = getDonationAmount();
    if (donationAmount <= 0) {
      setError("Хандивын дүнгээ зөв оруулна уу");
      return;
    }
    setError("");
    setShowPaymentModal(true);
  };

  // 2. "Шалгах" товч дээр дарахад гүйлгээг баталгаажуулна
  const confirmPayment = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/fundraisers/${fundraiserId}/donate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: getDonationAmount(),
          tip: getTipAmount(),
          donorId: user?.id,
          donorEmail: user?.emailAddresses[0]?.emailAddress,
        }),
      });

      if (response.ok) {
        toast.success("Таны хандивыг амжилттай хүлээн авлаа. Баярлалаа!", {
          position: "top-center",
        });
        router.push(`/fundraisers/${fundraiserId}`);
      } else {
        const data = await response.json();
        setError(data.error || "Гүйлгээг боловсруулахад алдаа гарлаа");
        setShowPaymentModal(false);
      }
    } catch (error) {
      setError("Алдаа гарлаа. Дахин оролдоно уу.");
      setShowPaymentModal(false);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!fundraiser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-primary/20 rounded-full animate-bounce" />
          <p className="text-muted-foreground font-medium">Түр хүлээнэ үү...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
      <SignedIn>
        {/* Модал нээлттэй үед арын хэсгийг blur болгоно */}
        <div className={`min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background transition-all duration-300 ${showPaymentModal ? "blur-xl scale-95 pointer-events-none" : ""}`}>
          <div className="max-w-5xl mx-auto px-4 py-8 md:py-16">
            
            <button
              onClick={() => router.back()}
              className="group flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-all"
            >
              <div className="p-2 rounded-full group-hover:bg-secondary transition-colors">
                <ArrowLeft className="w-4 h-4" />
              </div>
              <span className="text-sm font-medium">Буцах</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              
              {/* Зүүн тал - Хандивын маягт */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-card border border-border/40 shadow-2xl shadow-primary/5 rounded-3xl p-6 md:p-10">
                  <header className="mb-8">
                    <h2 className="text-3xl font-bold tracking-tight mb-2">Хандив өгөх</h2>
                    <p className="text-muted-foreground">Таны дэмжлэг зорилгод хүрэхэд тусална.</p>
                  </header>

                  <div className="space-y-8">
                    {/* Хандивын дүн сонгох */}
                    <div>
                      <label className="text-sm font-semibold mb-3 block">Дүн сонгох</label>
                      <div className="grid grid-cols-3 gap-3">
                        {PRESET_AMOUNTS.map((amount) => (
                          <button
                            key={amount}
                            onClick={() => handlePresetClick(amount)}
                            className={`py-4 px-2 rounded-2xl border-2 font-bold transition-all duration-200 ${
                              selectedAmount === amount
                                ? "border-primary bg-primary/5 text-primary scale-[1.02] shadow-md"
                                : "border-muted bg-transparent hover:border-primary/40 hover:bg-muted/50"
                            }`}
                          >
                            {amount.toLocaleString()}₮
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Дурын дүн */}
                    <div>
                      <label className="text-sm font-semibold mb-3 block">Өөр дүн оруулах</label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                          <span className="text-xl font-bold text-muted-foreground group-focus-within:text-primary transition-colors">₮</span>
                        </div>
                        <input
                          type="number"
                          value={customAmount}
                          onChange={(e) => handleCustomAmountChange(e.target.value)}
                          placeholder="0.00"
                          className="w-full pl-4 pr-10 py-5 bg-secondary/30 border-2 border-transparent focus:border-primary/20 focus:bg-background rounded-2xl outline-none text-2xl font-bold transition-all text-left"
                        />
                      </div>
                    </div>

                    {/* Platform Tip Section */}
                    <div className="p-5 bg-secondary/20 rounded-2xl border border-border/50">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                          <span className="text-sm font-semibold">Платформд нэмэлт дэмжлэг өгөх</span>
                        </div>
                        <span className="text-sm font-bold px-2 py-1 bg-background rounded-lg border">{tipPercentage}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="30"
                        value={tipPercentage}
                        onChange={(e) => setTipPercentage(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      />
                      <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
                        Bayn Tugo нь энэхүү аяныг үнэ төлбөргүй явуулахад тусалдаг. Таны шимтгэл биднийг аюулгүй, нээлттэй байхад туслах юм.
                      </p>
                    </div>

                    {/* Summary */}
                    <div className="space-y-3 pt-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Таны хандив</span>
                        <span className="font-medium">{getDonationAmount().toLocaleString()}₮</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Платформын шимтгэл</span>
                        <span className="font-medium">{getTipAmount().toLocaleString()}₮</span>
                      </div>
                      <div className="pt-3 border-t-2 border-dashed border-border flex justify-between items-end">
                        <span className="font-bold text-lg">Нийт дүн</span>
                        <span className="text-3xl font-black text-primary">{getTotalAmount().toLocaleString()}₮</span>
                      </div>
                    </div>

                    {error && (
                      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive flex items-center gap-2">
                        {error}
                      </div>
                    )}

                    <Button
                      onClick={handleDonate}
                      disabled={isProcessing || getDonationAmount() <= 0}
                      className="w-full h-16 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xl shadow-xl shadow-primary/20 transition-all active:scale-[0.98]"
                    >
                      <span className="flex items-center gap-2">
                        <Heart className="w-5 h-5 fill-current" />
                        Хандив өгөх
                      </span>
                    </Button>

                    {/* Security badges */}
                    <div className="flex flex-wrap justify-center gap-6 pt-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5" />
                        Аюулгүй SSL
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Хамгаалагдсан гүйлгээ
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                        <CreditCard className="w-3.5 h-3.5" />
                        PCI стандартын дагуу
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Баруун тал - Мэдээлэл */}
              <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-6">
                <div className="bg-card border border-border/40 rounded-3xl overflow-hidden shadow-xl">
                  <div className="p-8 bg-secondary/10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-4 uppercase tracking-tighter">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                      Идэвхтэй аян
                    </div>
                    <h1 className="text-2xl font-bold mb-6 leading-tight">
                      {fundraiser.title}
                    </h1>
                    
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground font-medium">Цугларсан</p>
                          <p className="text-3xl font-black">{fundraiser.raised?.toLocaleString()}₮</p>
                        </div>
                        <p className="text-sm font-bold text-muted-foreground mb-1">
                          Зорилго: {fundraiser.goal.toLocaleString()}₮
                        </p>
                      </div>

                      <div className="relative w-full h-4 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-1000 ease-out"
                          style={{
                            width: `${Math.min((fundraiser.raised / fundraiser.goal) * 100, 100)}%`,
                          }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        <span>{Math.round((fundraiser.raised / fundraiser.goal) * 100)}% Биелсэн</span>
                        <span>{fundraiser.category}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-8 border-t border-border/40 bg-card">
                    <h3 className="font-bold mb-3">Аяны тухай</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      {fundraiser.description}
                    </p>
                    <div className="flex items-center gap-3 p-4 rounded-2xl bg-muted/30">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                        <Heart className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">Баталгаажсан аян</p>
                        <p className="text-[11px] text-muted-foreground">Bayn Tugo-оор баталгаажсан</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* QPay Төлбөрийн Модал */}
        {showPaymentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div 
              className="absolute inset-0 bg-background/40 backdrop-blur-sm" 
              onClick={() => !isProcessing && setShowPaymentModal(false)} 
            />
            <div className="relative bg-card border border-border shadow-2xl rounded-[2.5rem] max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-300">
              <button 
                onClick={() => setShowPaymentModal(false)}
                className="absolute top-6 right-6 p-2 rounded-full bg-secondary/80 hover:bg-secondary transition-colors z-10"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="p-8 flex flex-col items-center text-center">
                <div className="mb-6">
                  <h3 className="text-2xl font-black mb-1 text-primary">QPay-ээр төлөх</h3>
                  <p className="text-sm text-muted-foreground font-medium">QR кодыг уншуулж гүйлгээгээ баталгаажуулна уу</p>
                </div>
                
                <div className="relative w-64 h-64 bg-white p-3 rounded-3xl shadow-inner mb-8 overflow-hidden group">
                  <img 
                    src="https://i.pinimg.com/736x/ab/ee/f2/abeef2eeeafae5ff21c72291245c0e35.jpg" 
                    alt="QPay QR"
                    className="w-full h-full object-cover rounded-2xl"
                  />
                  <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                </div>

                <div className="w-full space-y-4">
                  <div className="p-4 bg-secondary/40 rounded-2xl border border-border/50">
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest mb-1">Төлөх дүн</p>
                    <p className="text-3xl font-black text-primary">{getTotalAmount().toLocaleString()}₮</p>
                  </div>

                  <Button
                    onClick={confirmPayment}
                    disabled={isProcessing}
                    className="w-full h-16 rounded-2xl bg-[#1d1d1f] hover:bg-black text-white font-bold text-lg transition-all shadow-lg shadow-black/10"
                  >
                    {isProcessing ? "Шалгаж байна..." : "Шалгах"}
                  </Button>
                  
                  <p className="text-[10px] text-muted-foreground">
                    Төлбөр төлөгдсөний дараа "Шалгах" товчийг дарна уу.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </SignedIn>
    </>
  );
}