import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Camera, Leaf, Loader2, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CROP_OPTIONS, type CropType, type DiseaseAnalysis } from '@/types/agri';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';

const MOCK_DISEASE_DATA: Record<string, Partial<DiseaseAnalysis>> = {
  rice: {
    diseaseName: 'Leaf Blast',
    confidence: 92,
    severity: 'high',
    description: 'Leaf blast detected on Rice leaf. This fungal disease causing spindle-shaped lesions.',
    symptoms: ['Spindle-shaped spots with gray or white centers', 'Brown or reddish-brown margins', 'Leaves drying up'],
    treatment: ['Spray Tricyclazole 75 WP @ 0.6g/L', 'Avoid excessive Nitrogen fertilizer'],
    preventiveMeasures: ['Use resistant varieties', 'Treat seeds with fungicides', 'Maintain proper water level']
  },
  wheat: {
    diseaseName: 'Yellow Rust',
    confidence: 88,
    severity: 'medium',
    description: 'Yellow rust (stripe rust) symptoms visible on leaf surface.',
    symptoms: ['Yellow streaks (pustules) on leaves', 'Stunted growth', 'Powdery spores'],
    treatment: ['Propiconazole 25 EC spray', 'Remove infected plants'],
    preventiveMeasures: ['Early sowing', 'Crop rotation', 'Grow resistant varieties']
  },
  tomato: {
    diseaseName: 'Early Blight',
    confidence: 90,
    severity: 'medium',
    description: 'Early Blight detected. Symptoms include concentric rings on leaves.',
    symptoms: ['Dark concentric rings on leaves', 'Yellowing of lower leaves', 'Fruit rot'],
    treatment: ['Apply Copper Fungicide', 'Trim infected leaves'],
    preventiveMeasures: ['Mulching', 'Drip irrigation', 'Crop rotation']
  },
  potato: {
    diseaseName: 'Late Blight',
    confidence: 94,
    severity: 'high',
    description: 'Late Blight detected. This is a serious disease causing black lesions.',
    symptoms: ['Dark patches on leaves', 'White fungal growth', 'Rotting tubers'],
    treatment: ['Apply Metalaxyl fungicide', 'Destroy infected haulms'],
    preventiveMeasures: ['Use healthy seed tubers', 'Earthing up', 'Fungicide spray']
  },
  corn: {
    diseaseName: 'Leaf Blight',
    confidence: 89,
    severity: 'medium',
    description: 'Northern Corn Leaf Blight detected.',
    symptoms: ['Long grayish-green lesions', 'Wilting'],
    treatment: ['Fungicide application'],
    preventiveMeasures: ['Resistant hybrids', 'Clean cultivation']
  },
  default: {
    diseaseName: 'Healthy Crop',
    confidence: 96,
    severity: 'low',
    description: 'No significant disease detected. The crop appears healthy.',
    symptoms: [],
    treatment: ['Continue regular monitoring', 'Maintain proper irrigation'],
    preventiveMeasures: ['Regular weeding', 'Balanced fertilization']
  }
};

export function DiseaseScanner() {
  const { t, language } = useLanguage();
  const [selectedCrop, setSelectedCrop] = useState<CropType | ''>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<DiseaseAnalysis | null>(null);
  const [scanProgress, setScanProgress] = useState(0);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setAnalysisResult(null);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setAnalysisResult(null);
    }
  }, []);

  const analyzeImage = async () => {
    if (!imagePreview || !selectedCrop) {
      toast.error(t('scanner.selectCropError'));
      return;
    }

    setIsAnalyzing(true);
    setScanProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setScanProgress(prev => Math.min(prev + 10, 90));
    }, 300);

    try {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      const cropKey = selectedCrop && MOCK_DISEASE_DATA[selectedCrop.toLowerCase()]
        ? selectedCrop.toLowerCase()
        : 'default';

      const mockData = MOCK_DISEASE_DATA[cropKey] || MOCK_DISEASE_DATA.default;

      // Ensure all required fields are present by merging with defaults or checking
      const mockResult: DiseaseAnalysis = {
        diseaseName: mockData.diseaseName || 'Unknown',
        confidence: mockData.confidence || 0,
        severity: (mockData.severity as 'low' | 'medium' | 'high' | 'critical') || 'low',
        description: mockData.description || 'No description available',
        symptoms: mockData.symptoms || [],
        treatment: mockData.treatment || [],
        preventiveMeasures: mockData.preventiveMeasures || [],
        recommendedProducts: [
          { name: 'Copper Fungicide', type: 'fungicide', dosage: '2.5g per Liter' },
          { name: 'Neem Oil', type: 'pesticide', dosage: '5ml per Liter' }
        ]
      };

      setScanProgress(100);
      setAnalysisResult(mockResult);
      toast.success(t('scanner.analysisComplete'));
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error(t('scanner.analysisError'));
    } finally {
      clearInterval(progressInterval);
      setIsAnalyzing(false);
    }
  };

  const resetScanner = () => {
    setImageFile(null);
    setImagePreview(null);
    setAnalysisResult(null);
    setScanProgress(0);
  };

  const getSeverityLabel = (severity: string) => {
    const labels: Record<string, string> = {
      low: t('scanner.severityLow'),
      medium: t('scanner.severityMedium'),
      high: t('scanner.severityHigh'),
      critical: t('scanner.severityCritical'),
    };
    return labels[severity] || severity;
  };

  const severityConfig = {
    low: { color: 'text-primary', bg: 'bg-primary/10', label: t('scanner.severityLow') },
    medium: { color: 'text-warning-foreground', bg: 'bg-warning/10', label: t('scanner.severityMedium') },
    high: { color: 'text-destructive', bg: 'bg-destructive/10', label: t('scanner.severityHigh') },
    critical: { color: 'text-destructive', bg: 'bg-destructive/20', label: t('scanner.severityCritical') },
  };

  const getCropLabel = (value: string) => {
    const key = `crop.${value}`;
    return t(key) !== key ? t(key) : CROP_OPTIONS.find(c => c.value === value)?.label || value;
  };


  // Camera Logic
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useCallback((node: HTMLVideoElement | null) => {
    if (node && isCameraOpen) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        .then(stream => {
          node.srcObject = stream;
        })
        .catch(err => {
          console.error("Camera access error:", err);
          toast.error(t('scanner.cameraError') || "Camera access failed");
          setIsCameraOpen(false);
        });
    }
  }, [isCameraOpen, t]);

  const captureImage = useCallback(() => {
    const video = document.querySelector('video');
    if (video) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setImagePreview(dataUrl);

        // Convert to File
        fetch(dataUrl)
          .then(res => res.blob())
          .then(blob => {
            const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
            setImageFile(file);
          });

        stopCamera();
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    const video = document.querySelector('video');
    if (video && video.srcObject) {
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Leaf className="h-6 w-6 text-primary" />
            {t('scanner.title')}
          </h1>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 animate-pulse font-mono text-[10px]">
            AI PROTOTYPE MODE
          </Badge>
        </div>
        <p className="text-muted-foreground">
          {t('scanner.desc')}
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <Card className="p-6">
            <h2 className="font-semibold mb-4">{t('scanner.stepOne')}</h2>

            {/* Crop Selection */}
            <div className="mb-4">
              <label className="text-sm font-medium mb-2 block">{t('scanner.cropType')}</label>
              <Select value={selectedCrop} onValueChange={(v) => setSelectedCrop(v as CropType)}>
                <SelectTrigger>
                  <SelectValue placeholder={t('scanner.selectYourCrop')} />
                </SelectTrigger>
                <SelectContent>
                  {CROP_OPTIONS.map(crop => (
                    <SelectItem key={crop.value} value={crop.value}>
                      <span className="flex items-center gap-2">
                        <span>{crop.icon}</span>
                        <span>{getCropLabel(crop.value)}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Image Upload Area */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className={cn(
                "relative border-2 border-dashed rounded-xl p-8 text-center transition-all overflow-hidden",
                "hover:border-primary hover:bg-primary/5",
                imagePreview ? "border-primary bg-primary/5" : "border-muted-foreground/30",
                isCameraOpen && "p-0 border-primary"
              )}
            >
              <AnimatePresence mode="wait">
                {isCameraOpen ? (
                  <motion.div
                    key="camera"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="relative w-full h-[300px] bg-black flex flex-col"
                  >
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
                      <Button variant="destructive" size="sm" onClick={stopCamera}>
                        {t('scanner.cancel') || 'Cancel'}
                      </Button>
                      <Button variant="default" size="sm" onClick={captureImage}>
                        {t('scanner.capture') || 'Capture'}
                      </Button>
                    </div>
                  </motion.div>
                ) : imagePreview ? (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="relative"
                  >
                    <img
                      src={imagePreview}
                      alt="Crop preview"
                      className="max-h-64 mx-auto rounded-lg shadow-md"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={resetScanner}
                    >
                      <X className="h-4 w-4" />
                    </Button>

                    {/* Scanning overlay */}
                    {isAnalyzing && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="absolute inset-0 bg-background/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center"
                      >
                        <div className="relative mb-4">
                          <Loader2 className="h-12 w-12 text-primary animate-spin" />
                          <div className="absolute inset-0 h-full w-full border-4 border-primary/30 rounded-full scanning" />
                        </div>
                        <p className="font-medium">{t('scanner.analyzingCrop')}</p>
                        <div className="w-48 mt-3">
                          <Progress value={scanProgress} className="h-2" />
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="upload"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="font-medium mb-1">{t('scanner.dropImage')}</p>
                    <p className="text-sm text-muted-foreground mb-4">{t('scanner.orClick')}</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                    />
                    <div className="flex gap-2 justify-center relative z-20">
                      <Button variant="outline" size="sm" className="pointer-events-none">
                        <Upload className="h-4 w-4 mr-2" />
                        {t('scanner.upload')}
                      </Button>
                      <Button variant="outline" size="sm" onClick={(e) => {
                        e.preventDefault();
                        setIsCameraOpen(true);
                      }}>
                        <Camera className="h-4 w-4 mr-2" />
                        {t('scanner.camera')}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Analyze Button */}
            <Button
              className="w-full mt-4"
              size="lg"
              disabled={!imagePreview || !selectedCrop || isAnalyzing || isCameraOpen}
              onClick={analyzeImage}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t('scanner.analyzing')}
                </>
              ) : (
                <>
                  <Leaf className="h-4 w-4 mr-2" />
                  {t('scanner.analyzeCrop')}
                </>
              )}
            </Button>
          </Card>
        </motion.div>

        {/* Results Section */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <Card className="p-6 h-full">
            <h2 className="font-semibold mb-4">{t('scanner.stepTwo')}</h2>

            <AnimatePresence mode="wait">
              {analysisResult ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {/* Disease Name & Severity */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold">{analysisResult.diseaseName}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t('scanner.confidence')}: {analysisResult.confidence}%
                      </p>
                    </div>
                    <Badge className={cn(severityConfig[analysisResult.severity].bg, severityConfig[analysisResult.severity].color)}>
                      {severityConfig[analysisResult.severity].label}
                    </Badge>
                  </div>

                  {/* Severity Meter */}
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{t('scanner.severity')}</span>
                      <span className={severityConfig[analysisResult.severity].color}>
                        {analysisResult.severity === 'low' ? '25%' :
                          analysisResult.severity === 'medium' ? '50%' :
                            analysisResult.severity === 'high' ? '75%' : '95%'}
                      </span>
                    </div>
                    <Progress
                      value={analysisResult.severity === 'low' ? 25 :
                        analysisResult.severity === 'medium' ? 50 :
                          analysisResult.severity === 'high' ? 75 : 95}
                      className="h-3"
                    />
                  </div>

                  {/* Description */}
                  <p className="text-sm text-muted-foreground">{analysisResult.description}</p>

                  {/* Accordion for details */}
                  <Accordion type="multiple" className="w-full">
                    <AccordionItem value="symptoms">
                      <AccordionTrigger className="text-sm">
                        <span className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-warning" />
                          {t('scanner.symptoms')}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                          {analysisResult.symptoms.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="treatment">
                      <AccordionTrigger className="text-sm">
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                          {t('scanner.treatment')}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                          {analysisResult.treatment.map((t, i) => <li key={i}>{t}</li>)}
                        </ol>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="prevention">
                      <AccordionTrigger className="text-sm">
                        <span className="flex items-center gap-2">
                          <Leaf className="h-4 w-4 text-primary" />
                          {t('scanner.prevention')}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                          {analysisResult.preventiveMeasures.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center py-12"
                >
                  <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Leaf className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium mb-1">{t('scanner.noAnalysis')}</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    {t('scanner.noAnalysisDesc')}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
