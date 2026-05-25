import { useListMonitoringEvents, useListAlerts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Activity, MapPin, Search, AlertCircle, Radio, Clock } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Monitoring() {
  const { data: events, isLoading: eventsLoading } = useListMonitoringEvents({ limit: 50 });
  const { data: alerts, isLoading: alertsLoading } = useListAlerts();
  const [searchTerm, setSearchTerm] = useState("");

  const activeAlerts = alerts?.filter(a => a.isActive) || [];

  const getSeverityColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'critical': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low': return 'bg-green-500/10 text-green-500 border-green-500/20';
      default: return 'bg-secondary text-muted-foreground border-border';
    }
  };

  const getEventIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'mutation_detected': return <Activity className="h-4 w-4" />;
      case 'spread': return <MapPin className="h-4 w-4" />;
      case 'outbreak': return <AlertTriangle className="h-4 w-4" />;
      case 'contained': return <AlertCircle className="h-4 w-4 text-green-500" />;
      default: return <Radio className="h-4 w-4" />;
    }
  };

  const filteredEvents = events?.filter(e => 
    e.virusName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    e.region.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.eventType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Radio className="h-6 w-6 text-primary" />
            Global Monitoring
          </h1>
          <p className="text-muted-foreground mt-1">Real-time telemetry of viral spread and mutation events.</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search events or regions..." 
            className="pl-8 bg-background border-border" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {activeAlerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 shrink-0">
          {activeAlerts.map(alert => (
            <Card key={alert.id} className="bg-destructive/5 border-destructive/20 shadow-[0_0_15px_rgba(220,38,38,0.1)]">
              <CardHeader className="pb-2 flex flex-row items-start justify-between space-y-0">
                <CardTitle className="text-sm font-mono text-destructive flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  {alert.title}
                </CardTitle>
                <Badge variant="outline" className="bg-destructive/20 text-destructive border-transparent text-[10px] uppercase tracking-wider">
                  {alert.severity}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-foreground/80 mb-2">{alert.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {alert.region}</span>
                  <span className="flex items-center gap-1"><Activity className="h-3 w-3" /> {alert.virusName}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="bg-card border-border flex-1 flex flex-col min-h-0">
        <CardHeader className="pb-3 border-b border-border/50 shrink-0">
          <CardTitle className="text-lg font-mono flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Live Event Feed
          </CardTitle>
          <CardDescription>Continuous stream of global intelligence</CardDescription>
        </CardHeader>
        <CardContent className="p-0 flex-1 overflow-hidden relative">
          <ScrollArea className="h-full absolute inset-0">
            {eventsLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : filteredEvents?.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
                <Radio className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="font-mono text-lg text-foreground mb-1">No events detected</p>
                <p className="text-sm">Monitoring systems are active.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {filteredEvents?.map((event) => (
                  <div key={event.id} className="p-4 hover:bg-secondary/30 transition-colors flex flex-col sm:flex-row gap-4 sm:items-center">
                    <div className="flex-shrink-0 pt-1">
                      <div className={`p-2 rounded-full border ${
                        event.severity === 'critical' ? 'bg-destructive/10 border-destructive/30 text-destructive' :
                        event.severity === 'high' ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' :
                        event.severity === 'medium' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500' :
                        'bg-primary/10 border-primary/30 text-primary'
                      }`}>
                        {getEventIcon(event.eventType)}
                      </div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-medium text-foreground truncate">{event.virusName}</span>
                        <Badge variant="outline" className={`text-[10px] uppercase tracking-wider h-5 ${getSeverityColor(event.severity)}`}>
                          {event.severity}
                        </Badge>
                      </div>
                      <p className="text-sm text-foreground/80 line-clamp-1 mb-1">{event.description || `${event.eventType.replace('_', ' ')} detected`}</p>
                      <div className="flex items-center text-xs text-muted-foreground gap-3 font-mono">
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {event.region}{event.country ? `, ${event.country}` : ''}</span>
                        {event.casesReported != null && <span>• {event.casesReported.toLocaleString()} cases</span>}
                      </div>
                    </div>

                    <div className="flex-shrink-0 text-xs text-muted-foreground font-mono self-start sm:self-center">
                      {format(parseISO(event.createdAt), 'MMM d, HH:mm:ss')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
