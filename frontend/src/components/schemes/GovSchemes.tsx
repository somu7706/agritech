import { useState } from 'react';
import { motion } from 'framer-motion';
import { Landmark, ExternalLink, Search, ChevronRight, ShieldCheck, Sprout, Coins, Tractor } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/contexts/LanguageContext';

interface Scheme {
    id: string;
    title: string;
    description: string;
    benefits: string[];
    eligibility: string;
    url: string;
    category: 'Financial' | 'Insurance' | 'Organic' | 'Infrastructure' | 'Marketing';
    icon: any;
}

const SCHEMES: Scheme[] = [
    {
        id: 'pm-kisan',
        title: 'PM Kisan Samman Nidhi',
        description: 'Income support of ₹6,000/- per year in three equal installments to all land holding farmer families.',
        benefits: ['₹6,000 per year direct transfer', 'No intermediaries', 'Digital integration'],
        eligibility: 'All landholding farmer families having cultivable landholding in their names.',
        url: 'https://pmkisan.gov.in/',
        category: 'Financial',
        icon: Coins
    },
    {
        id: 'pmfby',
        title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
        description: 'Comprehensive crop insurance coverage against non-preventable natural risks from pre-sowing to post-harvest.',
        benefits: ['Lowest premium rates', 'Full claim settlement', 'Technology based assessment'],
        eligibility: 'Farmers including sharecroppers and tenant farmers growing notified crops in notified areas.',
        url: 'https://pmfby.gov.in/',
        category: 'Insurance',
        icon: ShieldCheck
    },
    {
        id: 'kcc',
        title: 'Kisan Credit Card (KCC)',
        description: 'Adequate and timely credit support from the banking system under a single window with flexible and simplified procedure.',
        benefits: ['ATM enabled RuPay Card', 'Low interest rate (4% on prompt repayment)', 'Collateral free loan up to ₹1.60 Lakh'],
        eligibility: 'All farmers, tenant farmers, oral lessees & share croppers.',
        url: 'https://www.myscheme.gov.in/schemes/kcc',
        category: 'Financial',
        icon: Landmark
    },
    {
        id: 'pkvy',
        title: 'Paramparagat Krishi Vikas Yojana (PKVY)',
        description: 'Promotes organic farming through cluster approach and Participatory Guarantee System of certification.',
        benefits: ['₹50,000/ha financial assistance', 'Market linkage support', 'Organic certification'],
        eligibility: 'Farmers interested in organic farming in clusters.',
        url: 'https://drys.dbtbharat.gov.in/scheme/paramparagat-krishi-vikas-yojana',
        category: 'Organic',
        icon: Sprout
    },
    {
        id: 'enam',
        title: 'eNAM (National Agriculture Market)',
        description: 'Pan-India electronic trading portal which networks the existing APMC mandis to create a unified national market for agricultural commodities.',
        benefits: ['Better price discovery', 'Transparent auction process', 'Direct online payment'],
        eligibility: 'Farmers wishing to sell produce in regulated Mandis.',
        url: 'https://enam.gov.in/',
        category: 'Marketing',
        icon: Tractor
    },
    {
        id: 'soil-health',
        title: 'Soil Health Card Scheme',
        description: 'Field-specific detailed report of soil fertility status and other important soil parameters that affect crop productivity.',
        benefits: ['Nutrient status detailed report', 'Fertilizer recommendations', 'Improved yield'],
        eligibility: 'All farmers.',
        url: 'https://soilhealth.dac.gov.in/',
        category: 'Infrastructure',
        icon: Sprout
    }
];

export function GovSchemes() {
    const { t } = useLanguage();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('All');

    const filteredSchemes = SCHEMES.filter(scheme => {
        const matchesSearch = scheme.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            scheme.description.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || scheme.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const categories = ['All', ...Array.from(new Set(SCHEMES.map(s => s.category)))];

    return (
        <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Landmark className="h-6 w-6 text-primary" />
                        Government Schemes (Sarkari Yojna)
                    </h1>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                        OFFICIAL LINKS
                    </Badge>
                </div>
                <p className="text-muted-foreground">
                    Access real-time information and direct application links for major government agricultural schemes.
                </p>
            </motion.div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search schemes..."
                        className="pl-9"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                    {categories.map(cat => (
                        <Button
                            key={cat}
                            variant={selectedCategory === cat ? "default" : "outline"}
                            size="sm"
                            onClick={() => setSelectedCategory(cat)}
                            className="whitespace-nowrap"
                        >
                            {cat}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSchemes.map((scheme, index) => (
                    <motion.div
                        key={scheme.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                    >
                        <Card className="h-full flex flex-col hover:shadow-lg transition-shadow border-l-4 border-l-primary/60">
                            <div className="p-6 flex-1">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                        <scheme.icon className="h-5 w-5 text-primary" />
                                    </div>
                                    <Badge variant="secondary">{scheme.category}</Badge>
                                </div>

                                <h3 className="font-bold text-lg mb-2">{scheme.title}</h3>
                                <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                                    {scheme.description}
                                </p>

                                <div className="space-y-3">
                                    <div>
                                        <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Benefits</h4>
                                        <ul className="text-sm space-y-1">
                                            {scheme.benefits.slice(0, 2).map((b, i) => (
                                                <li key={i} className="flex items-center gap-2">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                                    {b}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 pt-0 mt-auto">
                                <Button
                                    className="w-full group"
                                    onClick={() => window.open(scheme.url, '_blank')}
                                >
                                    Visit Official Portal
                                    <ExternalLink className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </div>
                        </Card>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
