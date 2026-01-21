import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  MapPin,
  Users,
  Building2,
  ShoppingCart,
  Star,
  Phone,
  IndianRupee,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Truck,
  Sparkles,
  Loader2,
  MessageCircle,
  Copy,
  Languages
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { CROP_OPTIONS, CropType } from '@/types/agri';
import { cn } from '@/lib/utils';
import axios from 'axios';

interface DemandRegion {
  id: string;
  name: string;
  state: string;
  demandLevel: 'high' | 'medium' | 'low';
  priceMultiplier: number;
  shortage: boolean;
  crops: CropType[];
}

interface Buyer {
  id: string;
  name: string;
  type: 'market' | 'bulk' | 'consumer' | 'exporter';
  location: string;
  trustScore: number;
  preferredCrops: CropType[];
  priceRange: { min: number; max: number };
  contactAvailable: boolean;
  verified: boolean;
  phoneNumber: string;
  website: string;
}

interface SupplyChainAnalysis {
  marketSnapshot: {
    demandLevel: 'High' | 'Medium' | 'Low';
    supplyStatus: 'Shortage' | 'Balanced' | 'Surplus';
    pricePotential: string;
  };
  supplyGap: {
    gapPercentage: string;
    bottleneck: string;
  };
  recommendations: {
    bestCrop: string;
    quantity: string;
    window: string;
    profit: string;
  };
  surplusRegions: string[];
}

const MOCK_SC_DATA: Record<string, SupplyChainAnalysis> = {
  '1': { // Delhi
    marketSnapshot: { demandLevel: 'High', supplyStatus: 'Shortage', pricePotential: '+25%' },
    supplyGap: { gapPercentage: '-30%', bottleneck: 'Transport Delay from Punjab' },
    recommendations: { bestCrop: 'Tomato', quantity: '12-15 Tons', window: '2-4 Days', profit: '₹12,000/ton extra' },
    surplusRegions: ['Nashik, MH', 'Kolar, KA']
  },
  '2': { // Mumbai
    marketSnapshot: { demandLevel: 'High', supplyStatus: 'Shortage', pricePotential: '+20%' },
    supplyGap: { gapPercentage: '-25%', bottleneck: 'Storage Limitation in Nashik' },
    recommendations: { bestCrop: 'Onion', quantity: '8-10 Tons', window: '3-5 Days', profit: '₹8,000/ton extra' },
    surplusRegions: ['Lasalgaon, MH', 'Kurnool, AP']
  },
  '3': { // Bangalore
    marketSnapshot: { demandLevel: 'Medium', supplyStatus: 'Balanced', pricePotential: '+15%' },
    supplyGap: { gapPercentage: '-10%', bottleneck: 'Local Oversupply Risk' },
    recommendations: { bestCrop: 'Potato', quantity: '5-8 Tons', window: '5-7 Days', profit: '₹5,000/ton extra' },
    surplusRegions: ['Hassan, KA', 'Agra, UP']
  },
  '4': { // Chennai
    marketSnapshot: { demandLevel: 'High', supplyStatus: 'Shortage', pricePotential: '+18%' },
    supplyGap: { gapPercentage: '-20%', bottleneck: 'Transport Strike Risk' },
    recommendations: { bestCrop: 'Rice', quantity: '20 Tons', window: 'Next 10 Days', profit: '₹15,000/ton extra' },
    surplusRegions: ['Nellore, AP', 'Thanjavur, TN']
  },
  '5': { // Hyderabad
    marketSnapshot: { demandLevel: 'Medium', supplyStatus: 'Balanced', pricePotential: '+12%' },
    supplyGap: { gapPercentage: '-5%', bottleneck: 'Consistent Supply' },
    recommendations: { bestCrop: 'Chili', quantity: '2-3 Tons', window: 'Immediate', profit: '₹20,000/ton extra' },
    surplusRegions: ['Guntur, AP', 'Khammam, TS']
  },
  '6': { // Kolkata
    marketSnapshot: { demandLevel: 'High', supplyStatus: 'Shortage', pricePotential: '+22%' },
    supplyGap: { gapPercentage: '-28%', bottleneck: 'Cold Storage Full' },
    recommendations: { bestCrop: 'Potato', quantity: '15 Tons', window: '3-6 Days', profit: '₹9,000/ton extra' },
    surplusRegions: ['Hooghly, WB', 'Bardhaman, WB']
  }
};

interface DraftMessages {
  english: string;
  hindi: string;
  telugu: string;
}

const DEMAND_REGIONS: DemandRegion[] = [
  { id: '1', name: 'Delhi NCR', state: 'Delhi', demandLevel: 'high', priceMultiplier: 1.25, shortage: true, crops: ['tomato', 'onion', 'potato'] },
  { id: '2', name: 'Mumbai Metro', state: 'Maharashtra', demandLevel: 'high', priceMultiplier: 1.20, shortage: true, crops: ['rice', 'wheat', 'onion'] },
  { id: '3', name: 'Bangalore Urban', state: 'Karnataka', demandLevel: 'medium', priceMultiplier: 1.15, shortage: false, crops: ['tomato', 'chili', 'corn'] },
  { id: '4', name: 'Chennai Metro', state: 'Tamil Nadu', demandLevel: 'high', priceMultiplier: 1.18, shortage: true, crops: ['rice', 'groundnut', 'sugarcane'] },
  { id: '5', name: 'Hyderabad', state: 'Telangana', demandLevel: 'medium', priceMultiplier: 1.12, shortage: false, crops: ['rice', 'chili', 'cotton'] },
  { id: '6', name: 'Kolkata Metro', state: 'West Bengal', demandLevel: 'high', priceMultiplier: 1.22, shortage: true, crops: ['rice', 'potato', 'onion'] }
];

const BUYERS: Buyer[] = [
  { id: '1', name: 'Reliance Fresh', type: 'bulk', location: 'Pan India', trustScore: 4.8, preferredCrops: ['tomato', 'potato', 'onion', 'rice'], priceRange: { min: 2000, max: 3500 }, contactAvailable: true, verified: true, phoneNumber: '+919988776655', website: 'https://www.reliancefresh.in' },
  { id: '2', name: 'BigBasket Direct', type: 'bulk', location: 'Metro Cities', trustScore: 4.6, preferredCrops: ['tomato', 'onion', 'potato', 'corn'], priceRange: { min: 1800, max: 3200 }, contactAvailable: true, verified: true, phoneNumber: '+919876543210', website: 'https://www.bigbasket.com' },
  { id: '3', name: 'Azadpur Mandi', type: 'market', location: 'Delhi', trustScore: 4.2, preferredCrops: ['tomato', 'onion', 'potato', 'chili'], priceRange: { min: 1500, max: 4000 }, contactAvailable: true, verified: true, phoneNumber: '+911123456789', website: 'https://www.agmarknet.gov.in' },
  { id: '4', name: 'Krishi Exports Ltd', type: 'exporter', location: 'Mumbai', trustScore: 4.5, preferredCrops: ['rice', 'groundnut', 'cotton', 'soybean'], priceRange: { min: 3000, max: 8000 }, contactAvailable: true, verified: true, phoneNumber: '+912233445566', website: 'https://apeda.gov.in' },
  { id: '5', name: 'FarmFresh Co-op', type: 'consumer', location: 'Hyderabad', trustScore: 4.3, preferredCrops: ['rice', 'tomato', 'chili', 'onion'], priceRange: { min: 1600, max: 2800 }, contactAvailable: false, verified: false, phoneNumber: '+914012345678', website: 'https://www.farmfresh.com' },
  { id: '6', name: 'Kisan Market Hub', type: 'market', location: 'Bangalore', trustScore: 4.0, preferredCrops: ['tomato', 'corn', 'potato'], priceRange: { min: 1400, max: 3000 }, contactAvailable: true, verified: true, phoneNumber: '+918098765432', website: 'https://www.enam.gov.in' }
];

function TrustScore({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={cn("h-3 w-3", star <= Math.floor(score) ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground")} />
      ))}
      <span className="text-xs text-muted-foreground ml-1">{score.toFixed(1)}</span>
    </div>
  );
}

function BuyerTypeIcon({ type }: { type: Buyer['type'] }) {
  switch (type) {
    case 'market': return <ShoppingCart className="h-4 w-4" />;
    case 'bulk': return <Building2 className="h-4 w-4" />;
    case 'consumer': return <Users className="h-4 w-4" />;
    case 'exporter': return <Truck className="h-4 w-4" />;
  }
}

export function DemandSupply() {
  const { t } = useLanguage();
  const [selectedCrop, setSelectedCrop] = useState<CropType | 'all'>('all');

  // AI States
  const [analyzingRegion, setAnalyzingRegion] = useState<string | null>(null);


  // Connection Draft States
  const [selectedBuyer, setSelectedBuyer] = useState<Buyer | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [drafts, setDrafts] = useState<DraftMessages | null>(null);
  const [messageLanguage, setMessageLanguage] = useState<'english' | 'hindi' | 'telugu'>('english');
  const [activeTab, setActiveTab] = useState('demand');

  const filteredRegions = selectedCrop === 'all' ? DEMAND_REGIONS : DEMAND_REGIONS.filter(r => r.crops.includes(selectedCrop));
  const filteredBuyers = selectedCrop === 'all' ? BUYERS : BUYERS.filter(b => b.preferredCrops.includes(selectedCrop));

  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [selectedAnalysisRegion, setSelectedAnalysisRegion] = useState<DemandRegion | null>(null);
  const [deliveryDate, setDeliveryDate] = useState<Date | undefined>(undefined);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const handleScheduleDelivery = (date: Date | undefined) => {
    setDeliveryDate(date);
    if (date) {
      setIsCalendarOpen(false);
      // Simulate API call
      setTimeout(() => {
        toast.success(`Delivery scheduled for ${format(date, 'PPP')}`, {
          description: `Transport arranged for ${selectedAnalysisRegion?.name}`,
        });

        // Trigger header notification
        const event = new CustomEvent('add-notification', {
          detail: {
            title: 'Delivery Scheduled',
            message: `Transport confirmed for ${selectedAnalysisRegion?.name} on ${format(date, 'PPP')}`,
            type: 'success'
          }
        });
        window.dispatchEvent(event);
      }, 500);
    }
  };

  const analyzeSupply = (region: DemandRegion) => {
    setAnalyzingRegion(region.id);

    // Simulate generic loading for effect
    setTimeout(() => {
      setAnalyzingRegion(null);
      setSelectedAnalysisRegion(region);
      setShowAnalysisModal(true);

      // Trigger AI Chatbot Event
      const analysisData = MOCK_SC_DATA[region.id] || MOCK_SC_DATA['1'];
      const event = new CustomEvent('open-ai-analytics', {
        detail: {
          regionName: region.name,
          analysisSummary: `Demand is ${analysisData.marketSnapshot.demandLevel} with a ${analysisData.supplyGap.gapPercentage} supply gap. \n\nRecommendation: Supply ${analysisData.recommendations.quantity} of ${analysisData.recommendations.bestCrop} within ${analysisData.recommendations.window} to gain ${analysisData.recommendations.profit}.`
        }
      });
      window.dispatchEvent(event);
    }, 800);
  };

  const generateDraft = async (buyer: Buyer) => {
    setIsDrafting(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'https://weak-baboons-sniff.loca.lt';
      const res = await axios.post(`${API_URL}/api/market/draft-message`, {
        crop: buyer.preferredCrops[0],
        location: 'My Farm',
        quantity: '5 Tons', // Mock default
        price: 'Market Price'
      });
      if (res.data.success) {
        setDrafts(res.data.data);
      }
    } catch (e) {
      console.error("Drafting failed", e);
    } finally {
      setIsDrafting(false);
    }
  };

  const openConnectModal = (buyer: Buyer) => {
    setSelectedBuyer(buyer);
    setDrafts(null); // Reset drafts
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Optional: Toast notification
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-neon-green to-agri-leaf bg-clip-text text-transparent">{t('demand.title')}</h1>
          <p className="text-muted-foreground mt-1">{t('demand.subtitle')}</p>
        </div>
        <Select value={selectedCrop} onValueChange={(v) => setSelectedCrop(v as CropType | 'all')}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Filter by crop" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Crops</SelectItem>
            {CROP_OPTIONS.map((crop) => (
              <SelectItem key={crop.value} value={crop.value}><span className="flex items-center gap-2"><span>{crop.icon}</span><span>{crop.label}</span></span></SelectItem>
            ))}
          </SelectContent>
        </Select>
      </motion.div>

      {/* Overview Banner */}
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
        <Card className="bg-gradient-to-r from-destructive/10 via-warning/10 to-success/10 border-primary/20">
          <CardContent className="py-6 grid md:grid-cols-3 gap-4 text-center">
            <div className="space-y-2"><AlertCircle className="h-8 w-8 text-destructive mx-auto" /><h3 className="font-semibold">{t('demand.problem')}</h3><p className="text-sm text-muted-foreground">{t('demand.problemDesc')}</p></div>
            <div className="space-y-2"><ArrowRight className="h-8 w-8 text-primary mx-auto" /><h3 className="font-semibold">{t('demand.solution')}</h3><p className="text-sm text-muted-foreground">{t('demand.solutionDesc')}</p></div>
            <div className="space-y-2"><CheckCircle2 className="h-8 w-8 text-success mx-auto" /><h3 className="font-semibold">{t('demand.impact')}</h3><p className="text-sm text-muted-foreground">{t('demand.impactDesc')}</p></div>
          </CardContent>
        </Card>
      </motion.div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 bg-muted/50">
          <TabsTrigger value="demand" className="gap-2"><TrendingUp className="h-4 w-4" />{t('demand.highDemandAreas')}</TabsTrigger>
          <TabsTrigger value="buyers" className="gap-2"><Users className="h-4 w-4" />{t('demand.potentialBuyers')}</TabsTrigger>
        </TabsList>

        <TabsContent value="demand" className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredRegions.map((region, index) => (
                <motion.div key={region.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                  <Card className={cn("glassmorphism transition-all hover:shadow-lg", region.shortage && "border-destructive/30 bg-destructive/5")}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MapPin className={cn("h-5 w-5", region.demandLevel === 'high' ? 'text-destructive' : 'text-warning')} />
                          <div><CardTitle className="text-lg">{region.name}</CardTitle><p className="text-xs text-muted-foreground">{region.state}</p></div>
                        </div>
                        {region.shortage && <Badge variant="destructive" className="animate-pulse">Shortage</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Standard Stats */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center"><span className="text-sm text-muted-foreground">Demand Level</span><Badge variant={region.demandLevel === 'high' ? 'destructive' : region.demandLevel === 'medium' ? 'secondary' : 'outline'}>{region.demandLevel.toUpperCase()}</Badge></div>
                        <div className="flex justify-between items-center"><span className="text-sm text-muted-foreground">Price Potential</span><span className="text-success font-semibold flex items-center"><TrendingUp className="h-4 w-4 mr-1" />+{((region.priceMultiplier - 1) * 100).toFixed(0)}%</span></div>
                      </div>

                      {/* AI Market Analysis */}
                      {/* Analyze Button */}
                      <div className="pt-2 border-t border-border">
                        <Button
                          variant="outline"
                          className="w-full gap-2 border-blue-500/20 text-blue-500 hover:bg-blue-500/10"
                          onClick={() => analyzeSupply(region)}
                          disabled={analyzingRegion === region.id}
                        >
                          {analyzingRegion === region.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                          Analyze Supply Chain
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </TabsContent>

        <TabsContent value="buyers" className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredBuyers.map((buyer, index) => (
                <motion.div key={buyer.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                  <Card className="glassmorphism transition-all hover:shadow-lg hover:border-primary/30">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn("p-2 rounded-lg", buyer.type === 'bulk' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}><BuyerTypeIcon type={buyer.type} /></div>
                          <div><CardTitle className="text-lg flex items-center gap-2">{buyer.name}{buyer.verified && <CheckCircle2 className="h-4 w-4 text-success" />}</CardTitle><p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{buyer.location}</p></div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between"><span className="text-sm text-muted-foreground">Trust Score</span><TrustScore score={buyer.trustScore} /></div>
                      <div className="flex justify-between"><span className="text-sm text-muted-foreground">Price</span><span className="text-sm font-medium">₹{buyer.priceRange.min} - ₹{buyer.priceRange.max}</span></div>
                      <div className="flex flex-wrap gap-1 pt-2">{buyer.preferredCrops.slice(0, 3).map(c => <Badge key={c} variant="outline" className="text-xs">{c}</Badge>)}</div>

                      <Button size="sm" className="w-full gap-2 mt-2" onClick={() => window.open(buyer.website, '_blank')}>
                        <MessageCircle className="h-4 w-4" /> Connect with Dealer
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </TabsContent>
      </Tabs>

      {/* Connect Modal */}
      <Dialog open={!!selectedBuyer} onOpenChange={(open) => !open && setSelectedBuyer(null)}>
        <DialogContent className="max-w-md bg-[#0f0f12] text-white border-white/10">
          <DialogHeader>
            <DialogTitle>Connect with {selectedBuyer?.name}</DialogTitle>
            <DialogDescription>Draft a professional message to start negotiations.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {!drafts ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-sm text-gray-400">Our AI can draft a negotiation message for you in multiple languages.</p>
                <Button onClick={() => selectedBuyer && generateDraft(selectedBuyer)} disabled={isDrafting} className="w-full">
                  {isDrafting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
                  Draft Message with AI
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
                  {(['english', 'hindi', 'telugu'] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setMessageLanguage(lang)}
                      className={cn("flex-1 py-1.5 text-xs rounded-md transition-all capitalize", messageLanguage === lang ? "bg-primary text-primary-foreground shadow-sm" : "hover:bg-white/5 text-gray-400")}
                    >
                      {lang}
                    </button>
                  ))}
                </div>

                <div className="relative group">
                  <textarea
                    className="w-full h-32 bg-black/20 border border-white/10 rounded-lg p-3 text-sm resize-none focus:outline-none focus:border-primary/50"
                    value={drafts[messageLanguage]}
                    readOnly
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="absolute top-2 right-2 h-8 w-8 bg-black/50 hover:bg-black/70"
                    onClick={() => copyToClipboard(drafts[messageLanguage])}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" className="w-full border-green-500/20 text-green-500 hover:bg-green-500/10 hover:text-green-400" onClick={() => window.open(`https://wa.me/${selectedBuyer?.phoneNumber?.replace('+', '')}?text=${encodeURIComponent(drafts[messageLanguage])}`, '_blank')}>
                    WhatsApp
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => window.open(`sms:${selectedBuyer?.phoneNumber}?body=${encodeURIComponent(drafts[messageLanguage])}`, '_blank')}>
                    SMS
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Supply Chain Analysis Modal */}
      <Dialog open={showAnalysisModal} onOpenChange={setShowAnalysisModal}>
        <DialogContent className="max-w-2xl bg-[#0f0f12] text-white border-white/10 p-0 overflow-hidden rounded-[2rem]">
          {selectedAnalysisRegion && (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-6 bg-gradient-to-r from-blue-900/50 to-purple-900/50 border-b border-white/10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                      <Sparkles className="h-6 w-6 text-blue-400" />
                      Supply Chain Analysis
                    </h2>
                    <p className="text-blue-200 mt-1">AI-assisted insights for <strong>{selectedAnalysisRegion.name}</strong></p>
                  </div>
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 px-3 py-1">AI GENERATED</Badge>
                </div>
              </div>

              <div className="p-6 space-y-8">
                {/* Section 1: Market Snapshot */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-center">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Demand Level</p>
                    <p className={cn("text-xl font-black", (MOCK_SC_DATA[selectedAnalysisRegion.id]?.marketSnapshot.demandLevel || 'High') === 'High' ? 'text-red-400' : 'text-yellow-400')}>
                      {MOCK_SC_DATA[selectedAnalysisRegion.id]?.marketSnapshot.demandLevel || 'HIGH'}
                    </p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-center">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Supply Status</p>
                    <p className="text-xl font-black text-orange-400">
                      {MOCK_SC_DATA[selectedAnalysisRegion.id]?.marketSnapshot.supplyStatus || 'SHORTAGE'}
                    </p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-green-500/10 animate-pulse" />
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 relative z-10">Price Potential</p>
                    <p className="text-xl font-black text-green-400 relative z-10">
                      {MOCK_SC_DATA[selectedAnalysisRegion.id]?.marketSnapshot.pricePotential || '+25%'}
                    </p>
                  </div>
                </div>

                {/* Section 2: Supply Gap Analysis */}
                <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">
                  <h3 className="font-bold flex items-center gap-2 mb-4 text-red-400">
                    <TrendingUp className="h-5 w-5" />
                    Supply Gap Analysis
                  </h3>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">Estimated Demand vs Supply</span>
                    <span className="font-bold text-red-400">{MOCK_SC_DATA[selectedAnalysisRegion.id]?.supplyGap.gapPercentage || '-30%'} GAP</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-4">
                    <div className="h-full bg-red-500 w-[70%]" />
                  </div>
                  <div className="flex items-start gap-2 text-sm text-red-300 bg-red-500/10 p-3 rounded-lg">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <p><strong>Primary Bottleneck:</strong> {MOCK_SC_DATA[selectedAnalysisRegion.id]?.supplyGap.bottleneck || 'Transport Delay'}</p>
                  </div>
                </div>

                {/* Section 2.5: Surplus Regions */}
                <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-4">
                  <h3 className="font-bold flex items-center gap-2 mb-3 text-blue-400 text-sm">
                    <MapPin className="h-4 w-4" />
                    Source from Surplus Regions (High Yield)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {MOCK_SC_DATA[selectedAnalysisRegion.id]?.surplusRegions.map((region, idx) => (
                      <Badge key={idx} variant="secondary" className="bg-blue-500/20 text-blue-300 hover:bg-blue-500/30">
                        {region}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Section 3: Smart Recommendations */}
                <div>
                  <h3 className="font-bold flex items-center gap-2 mb-4 text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                    Smart Recommendations
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl space-y-3">
                      <div className="flex justify-between">
                        <span className="text-xs text-emerald-200/60">BEST CROP TO SUPPLY</span>
                        <span className="font-bold text-emerald-400">{MOCK_SC_DATA[selectedAnalysisRegion.id]?.recommendations.bestCrop || 'Tomato'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-xs text-emerald-200/60">IDEAL QUANTITY</span>
                        <span className="font-bold text-white">{MOCK_SC_DATA[selectedAnalysisRegion.id]?.recommendations.quantity || '10 Tons'}</span>
                      </div>
                    </div>
                    <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl space-y-3">
                      <div className="flex justify-between">
                        <span className="text-xs text-emerald-200/60">DELIVERY WINDOW</span>
                        <span className="font-bold text-white">{MOCK_SC_DATA[selectedAnalysisRegion.id]?.recommendations.window || '2-4 Days'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-xs text-emerald-200/60">PROFIT INCREASE</span>
                        <span className="font-bold text-emerald-400">{MOCK_SC_DATA[selectedAnalysisRegion.id]?.recommendations.profit || 'High'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 4: Actions */}
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-900/20"
                    onClick={() => {
                      setShowAnalysisModal(false);
                      setActiveTab('buyers');
                      // Optional: Set crop filter to the recommended crop
                      const recommendedCrop = MOCK_SC_DATA[selectedAnalysisRegion.id]?.recommendations.bestCrop.toLowerCase();
                      const matchedCrop = CROP_OPTIONS.find(c => recommendedCrop?.includes(c.value))?.value;
                      if (matchedCrop) setSelectedCrop(matchedCrop);
                    }}
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Connect to Buyers
                  </Button>
                  <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white border-0 shadow-lg shadow-emerald-900/20"
                      >
                        <Truck className="h-4 w-4 mr-2" />
                        {deliveryDate ? format(deliveryDate, 'PPP') : "Schedule Delivery"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        mode="single"
                        selected={deliveryDate}
                        onSelect={handleScheduleDelivery}
                        initialFocus
                        disabled={(date) => date < new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div >
  );
}
