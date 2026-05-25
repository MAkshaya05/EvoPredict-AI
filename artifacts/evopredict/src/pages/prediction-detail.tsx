import { useGetPrediction, useGetPredictionReport, getGetPredictionQueryKey, getGetPredictionReportQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Dna, Download, AlertTriangle, Info, CheckCircle2, ShieldAlert } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

export default function PredictionDetail() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const id = parseInt(params.id || "0");
  
  const { data: prediction, isLoading: isPredLoading } = useGetPrediction(id, {
    query: { enabled: !!id, queryKey: getGetPredictionQueryKey(id) }
  });
  
  const { data: report, isLoading: isReportLoading } = useGetPredictionReport(id, {
    query: { enabled: !!id && prediction?.status === 'completed', queryKey: getGetPredictionReportQueryKey(id) }
  });

  const getRiskColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'critical': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low': return 'bg-green-500/10 text-green-500 border-green-500/20';
      default: return 'bg-secondary text-muted-foreground';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact?.toLowerCase()) {
      case 'severe': return 'text-destructive flex items-center gap-1';
      case 'moderate': return 'text-orange-500 flex items-center gap-1';
      case 'benign': return 'text-green-500 flex items-center gap-1';
      default: return 'text-muted-foreground flex items-center gap-1';
    }
  };

  const getImpactIcon = (impact: string) => {
    switch (impact?.toLowerCase()) {
      case 'severe': return <AlertTriangle className="h-3 w-3" />;
      case 'moderate': return <Info className="h-3 w-3" />;
      case 'benign': return <CheckCircle2 className="h-3 w-3" />;
      default: return null;
    }
  };

  if (isPredLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-[400px] w-full" /></div>;
  }

  if (!prediction) {
    return <div className="p-8 text-center">Prediction not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 mb-2">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/predictions")} className="h-8 w-8">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-3">
          Analysis Report: <span className="text-primary">{prediction.virusName}</span>
        </h1>
        <Badge variant="outline" className="ml-auto bg-card border-border font-mono">
          ID: #{prediction.id.toString().padStart(4, '0')}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Meta Info Card */}
        <Card className="bg-card border-border md:col-span-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-mono flex items-center">
              <Dna className="mr-2 h-5 w-5 text-primary" />
              Genomic Telemetry
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Status</p>
                <p className="text-sm font-medium uppercase tracking-wider text-foreground">{prediction.status}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Model Used</p>
                <p className="text-sm font-medium uppercase tracking-wider text-foreground">{prediction.model}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Timestamp</p>
                <p className="text-sm font-medium font-mono text-foreground">{format(parseISO(prediction.createdAt), 'MMM d, HH:mm')}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Seq Length</p>
                <p className="text-sm font-medium font-mono text-foreground">{prediction.sequenceLength ? `${prediction.sequenceLength.toLocaleString()} bp` : 'N/A'}</p>
              </div>
            </div>
            
            {prediction.summary && (
              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-sm text-foreground/80 leading-relaxed">{prediction.summary}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Risk Assessment Card */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-mono flex items-center">
              <ShieldAlert className="mr-2 h-5 w-5 text-muted-foreground" />
              Threat Assessment
            </CardTitle>
          </CardHeader>
          <CardContent>
            {prediction.status === 'completed' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Overall Risk</span>
                  <Badge className={`px-3 py-1 text-sm uppercase tracking-widest ${getRiskColor(prediction.riskLevel)}`}>
                    {prediction.riskLevel}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">AI Confidence</span>
                    <span className="font-mono font-bold text-primary">{(prediction.confidenceScore * 100).toFixed(1)}%</span>
                  </div>
                  <Progress value={prediction.confidenceScore * 100} className="h-2 bg-secondary" />
                </div>
                
                <div className="flex items-center justify-between text-sm pt-4 border-t border-border">
                  <span className="text-muted-foreground">Mutations Detected</span>
                  <span className="font-mono font-bold text-foreground text-lg">{prediction.mutationsFound || 0}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
                <p className="text-sm text-muted-foreground">Model is currently analyzing sequence data...</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mutation Details Table */}
      {prediction.status === 'completed' && (
        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-lg font-mono">Predicted Structural Mutations</CardTitle>
              <CardDescription>Detailed base-pair alterations and projected phenotypic impact.</CardDescription>
            </div>
            <Button variant="outline" size="sm" className="hidden sm:flex border-border/50 text-muted-foreground font-mono">
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {isReportLoading ? (
              <div className="p-8 space-y-4">
                {[1,2,3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : report?.mutations?.length ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-secondary/50">
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="w-[100px] font-mono text-xs tracking-wider">Position</TableHead>
                      <TableHead className="w-[150px] font-mono text-xs tracking-wider">Alteration</TableHead>
                      <TableHead className="font-mono text-xs tracking-wider">Projected Impact</TableHead>
                      <TableHead className="font-mono text-xs tracking-wider">Confidence</TableHead>
                      <TableHead className="font-mono text-xs tracking-wider max-w-[300px]">Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.mutations.map((mut, idx) => (
                      <TableRow key={idx} className="border-border hover:bg-secondary/30 transition-colors">
                        <TableCell className="font-mono font-medium text-foreground">
                          {mut.position.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 font-mono text-sm">
                            <span className="text-muted-foreground">{mut.originalBase}</span>
                            <ArrowLeft className="h-3 w-3 text-border rotate-180" />
                            <span className="text-primary font-bold">{mut.mutatedBase}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`text-xs uppercase tracking-wider font-medium ${getImpactColor(mut.impact)}`}>
                            {getImpactIcon(mut.impact)} {mut.impact}
                          </span>
                        </TableCell>
                        <TableCell>
                          {mut.confidence ? (
                            <span className="font-mono text-sm text-muted-foreground">
                              {(mut.confidence * 100).toFixed(0)}%
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[300px] truncate" title={mut.notes || ''}>
                          {mut.notes || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No mutation details available in the report.
              </div>
            )}
            
            {report?.recommendations && report.recommendations.length > 0 && (
              <div className="p-6 bg-secondary/20 border-t border-border">
                <h4 className="text-sm font-mono text-foreground mb-3 flex items-center">
                  <ShieldAlert className="w-4 h-4 mr-2 text-primary" />
                  Strategic Recommendations
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} className="leading-relaxed">{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
