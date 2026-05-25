import { useState } from "react";
import { useListPredictions, useCreatePrediction, useListViruses, getListPredictionsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from "date-fns";
import { Dna, Plus, Search, ArrowRight, Microchip, Loader2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  virusName: z.string().min(2, "Virus name is required"),
  virusId: z.string().optional(),
  model: z.string().min(1, "Model is required"),
  genomeSequence: z.string().optional(),
});

export default function Predictions() {
  const { data: predictions, isLoading } = useListPredictions();
  const { data: viruses } = useListViruses();
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");

  const createPrediction = useCreatePrediction();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      virusName: "",
      virusId: "",
      model: "advanced",
      genomeSequence: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (!user?.id) return;
    
    createPrediction.mutate({
      data: {
        userId: user.id,
        virusName: values.virusName,
        virusId: values.virusId ? parseInt(values.virusId) : undefined,
        model: values.model,
        genomeSequence: values.genomeSequence || undefined,
      }
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        form.reset();
        toast({
          title: "Analysis Initiated",
          description: "The AI model is now processing the genomic data.",
        });
        queryClient.invalidateQueries({ queryKey: getListPredictionsQueryKey() });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to initiate prediction analysis.",
        });
      }
    });
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'critical': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low': return 'bg-green-500/10 text-green-500 border-green-500/20';
      default: return 'bg-secondary text-muted-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-500';
      case 'running': return 'text-primary animate-pulse';
      case 'failed': return 'text-destructive';
      case 'pending': return 'text-yellow-500';
      default: return 'text-muted-foreground';
    }
  };

  const filteredPredictions = predictions?.filter(p => 
    p.virusName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.id.toString().includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white font-mono">Predictions</h1>
          <p className="text-muted-foreground mt-1">AI-driven viral mutation forecasting and genomic analysis.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-mono">
              <Plus className="mr-2 h-4 w-4" />
              Run New Analysis
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[550px] bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-mono text-xl">Initialize AI Analysis</DialogTitle>
              <DialogDescription>
                Configure the prediction parameters for genomic mutation forecasting.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="virusName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Virus Target Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. SARS-CoV-2 Variant B" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="virusId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Link to Tracked Virus (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select tracked virus" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">None (Novel)</SelectItem>
                            {viruses?.map(v => (
                              <SelectItem key={v.id} value={v.id.toString()}>{v.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="model"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>AI Model Architecture</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background">
                              <SelectValue placeholder="Select model" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="standard">Standard (Fast)</SelectItem>
                            <SelectItem value="advanced">Advanced (Deep Learning)</SelectItem>
                            <SelectItem value="experimental">Experimental (Quantum)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="genomeSequence"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Genomic Sequence Data (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Paste FASTA format or raw nucleotide sequence (ATCG...)" 
                          className="font-mono text-xs bg-background h-32 resize-none"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createPrediction.isPending} className="font-mono w-full sm:w-auto">
                    {createPrediction.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                    ) : (
                      <><Microchip className="mr-2 h-4 w-4" /> Run Prediction Model</>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-3 border-b border-border/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="text-lg font-mono">Prediction History</CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search predictions..." 
                className="pl-8 bg-background border-border/50 h-9 text-sm" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
              <p className="font-mono">Loading telemetry data...</p>
            </div>
          ) : filteredPredictions?.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
              <Dna className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="font-mono text-lg text-foreground mb-1">No predictions found</p>
              <p className="text-sm">Initiate a new analysis to generate mutation forecasts.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {filteredPredictions?.map((pred) => (
                <div 
                  key={pred.id} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-secondary/40 transition-colors cursor-pointer group"
                  onClick={() => setLocation(`/predictions/${pred.id}`)}
                >
                  <div className="flex items-start gap-4 mb-3 sm:mb-0">
                    <div className={`p-2 rounded-lg bg-secondary border border-border flex items-center justify-center`}>
                      <Dna className={`h-5 w-5 ${getStatusColor(pred.status)}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-foreground">{pred.virusName}</span>
                        <Badge variant="outline" className="text-[10px] h-5 uppercase tracking-wider border-border/50">
                          {pred.model}
                        </Badge>
                      </div>
                      <div className="flex items-center text-xs text-muted-foreground gap-3">
                        <span>ID: #{pred.id.toString().padStart(4, '0')}</span>
                        <span>•</span>
                        <span>{format(parseISO(pred.createdAt), 'MMM d, yyyy HH:mm')}</span>
                        {pred.status === 'completed' && (
                          <>
                            <span>•</span>
                            <span className="text-primary">{pred.mutationsFound} mutations</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 pl-12 sm:pl-0">
                    <div className="flex flex-col items-start sm:items-end">
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Status / Risk</span>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium uppercase tracking-wider ${getStatusColor(pred.status)}`}>
                          {pred.status}
                        </span>
                        {pred.status === 'completed' && (
                          <Badge variant="outline" className={getRiskColor(pred.riskLevel)}>
                            {pred.riskLevel}
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    {pred.status === 'completed' && (
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Confidence</span>
                        <span className="text-sm font-mono font-medium text-foreground">
                          {(pred.confidenceScore * 100).toFixed(1)}%
                        </span>
                      </div>
                    )}
                    
                    <Button variant="ghost" size="icon" className="text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all h-8 w-8 ml-2">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
