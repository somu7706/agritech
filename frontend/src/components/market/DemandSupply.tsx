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
}

interface AnalysisResult {
  crop: string;
  shortage_region: string;
  suggested_supply_regions: {
    region: string;
    confidence: string;
    distance_km: string;
    reason: string;
  }[];
  logistics_advice: string;
}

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
  { id: '1', name: 'Reliance Fresh', type: 'bulk', location: 'Pan India', trustScore: 4.8, preferredCrops: ['tomato', 'potato', 'onion', 'rice'], priceRange: { min: 2000, max: 3500 }, contactAvailable: true, verified: true, phoneNumber: '+919988776655' },
  { id: '2', name: 'BigBasket Direct', type: 'bulk', location: 'Metro Cities', trustScore: 4.6, preferredCrops: ['tomato', 'onion', 'potato', 'corn'], priceRange: { min: 1800, max: 3200 }, contactAvailable: true, verified: true, phoneNumber: '+919876543210' },
  { id: '3', name: 'Azadpur Mandi', type: 'market', location: 'Delhi', trustScore: 4.2, preferredCrops: ['tomato', 'onion', 'potato', 'chili'], priceRange: { min: 1500, max: 4000 }, contactAvailable: true, verified: true, phoneNumber: '+911123456789' },
  { id: '4', name: 'Krishi Exports Ltd', type: 'exporter', location: 'Mumbai', trustScore: 4.5, preferredCrops: ['rice', 'groundnut', 'cotton', 'soybean'], priceRange: { min: 3000, max: 8000 }, contactAvailable: true, verified: true, phoneNumber: '+912233445566' },
  { id: '5', name: 'FarmFresh Co-op', type: 'consumer', location: 'Hyderabad', trustScore: 4.3, preferredCrops: ['rice', 'tomato', 'chili', 'onion'], priceRange: { min: 1600, max: 2800 }, contactAvailable: false, verified: false, phoneNumber: '+914012345678' },
  { id: '6', name: 'Kisan Market Hub', type: 'market', location: 'Bangalore', trustScore: 4.0, preferredCrops: ['tomato', 'corn', 'potato'], priceRange: { min: 1400, max: 3000 }, contactAvailable: true, verified: true, phoneNumber: '+918098765432' }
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
  const [analysisResults, setAnalysisResults] = useState<Record<string, AnalysisResult>>({});

  // Connection Draft States
  const [selectedBuyer, setSelectedBuyer] = useState<Buyer | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [drafts, setDrafts] = useState<DraftMessages | null>(null);
  const [messageLanguage, setMessageLanguage] = useState<'english' | 'hindi' | 'telugu'>('english');

  const filteredRegions = selectedCrop === 'all' ? DEMAND_REGIONS : DEMAND_REGIONS.filter(r => r.crops.includes(selectedCrop));
  const filteredBuyers = selectedCrop === 'all' ? BUYERS : BUYERS.filter(b => b.preferredCrops.includes(selectedCrop));

  const analyzeSupply = async (region: DemandRegion) => {
    setAnalyzingRegion(region.id);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const res = await axios.post(`${API_URL}/api/market/analyze-supply`, {
        crop: region.crops[0], // Analyze primary crop for now
        shortageRegion: region.name
      });
      if (res.data.success) {
        setAnalysisResult(prev => ({ ...prev, [region.id]: res.data.data }));
      }
    } catch (e) {
      console.error("Analysis failed", e);
    } finally {
      setAnalyzingRegion(null);
    }
  };

  const generateDraft = async (buyer: Buyer) => {
    setIsDrafting(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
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

      <Tabs defaultValue="demand" className="space-y-4">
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
                      {region.shortage && (
                        <div className="pt-2 border-t border-border">
                          {!analysisResults[region.id] ? (
                            <Button
                              variant="outline"
                              className="w-full gap-2 border-blue-500/20 text-blue-500 hover:bg-blue-500/10"
                              onClick={() => analyzeSupply(region)}
                              disabled={analyzingRegion === region.id}
                            >
                              {analyzingRegion === region.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                              Analyze Supply Chain
                            </Button>
                          ) : (
                            <div className="space-y-3 bg-blue-500/5 p-3 rounded-lg border border-blue-500/10 text-sm">
                              <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="h-3 w-3 text-blue-500" />
                                <span className="font-semibold text-blue-500 text-xs uppercase tracking-wider">AI Insight</span>
                              </div>
                              <p className="text-xs text-muted-foreground">Shortage of <strong>{analysisResults[region.id].crop}</strong> detected.</p>

                              <div className="space-y-1">
                                <p className="text-xs font-medium">Suggested Surplus Regions:</p>
                                {analysisResults[region.id].suggested_supply_regions.map((r, i) => (
                                  <div key={i} className="flex justify-between items-center bg-white/5 p-1.5 rounded">
                                    <span className="text-xs">{r.region}</span>
                                    <Badge variant="outline" className="text-[10px] h-4">{r.confidence}</Badge>
                                  </div>
                                ))}
                              </div>
                              <p className="text-[10px] text-muted-foreground italic border-t border-white/5 pt-2 mt-2">
                                💡 {analysisResults[region.id].logistics_advice}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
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

                      {buyer.contactAvailable && (
                        <Button size="sm" className="w-full gap-2 mt-2" onClick={() => openConnectModal(buyer)}>
                          <MessageCircle className="h-4 w-4" /> Connect with Dealer
                        </Button>
                      )}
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
    </div>
  );
}
