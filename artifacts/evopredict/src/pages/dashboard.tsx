import { useGetDashboardStats, useGetMutationTrends, useGetRiskDistribution, useGetRegionActivity, useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, AlertTriangle, CheckCircle2, Clock, Dna, Globe, TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: trends, isLoading: trendsLoading } = useGetMutationTrends({ days: 30 });
  const { data: risks, isLoading: risksLoading } = useGetRiskDistribution();
  const { data: regions, isLoading: regionsLoading } = useGetRegionActivity();
  const { data: activities, isLoading: activitiesLoading } = useGetRecentActivity({ limit: 5 });

  const COLORS = {
    low: "hsl(142.1 76.2% 36.3%)",     // Green
    medium: "hsl(47.9 95.8% 53.1%)",   // Yellow
    high: "hsl(24.6 95% 53.1%)",       // Orange
    critical: "hsl(0 62.8% 30.6%)"     // Red
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white font-mono">Mission Control</h1>
          <p className="text-muted-foreground mt-1">Real-time overview of global viral activity and AI predictions.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Predictions" 
          value={stats?.totalPredictions} 
          icon={<Dna className="h-4 w-4 text-primary" />} 
          loading={statsLoading} 
          trend={stats?.weeklyPredictionsDelta}
        />
        <StatCard 
          title="Active Monitoring" 
          value={stats?.activeMonitoring} 
          icon={<Activity className="h-4 w-4 text-green-500" />} 
          loading={statsLoading} 
        />
        <StatCard 
          title="Critical Alerts" 
          value={stats?.criticalAlerts} 
          icon={<AlertTriangle className="h-4 w-4 text-destructive" />} 
          loading={statsLoading} 
          alert={stats?.criticalAlerts ? true : false}
        />
        <StatCard 
          title="AI Accuracy" 
          value={stats?.aiAccuracy ? `${(stats.aiAccuracy * 100).toFixed(1)}%` : undefined} 
          icon={<CheckCircle2 className="h-4 w-4 text-blue-400" />} 
          loading={statsLoading} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="col-span-1 lg:col-span-2 bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-mono flex items-center">
              <TrendingUp className="mr-2 h-5 w-5 text-primary" />
              Mutation Trends (30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorMutations" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickFormatter={(val) => format(parseISO(val), 'MMM d')}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                      labelFormatter={(val) => format(parseISO(val as string), 'MMM d, yyyy')}
                    />
                    <Area type="monotone" dataKey="mutations" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorMutations)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Risk Distribution */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-mono">Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {risksLoading ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <div className="h-[300px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={risks}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="count"
                      nameKey="riskLevel"
                      stroke="none"
                    >
                      {risks?.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.riskLevel as keyof typeof COLORS] || COLORS.low} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      formatter={(value, name) => [value, String(name).charAt(0).toUpperCase() + String(name).slice(1)]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-bold">{risks?.reduce((acc, curr) => acc + curr.count, 0) || 0}</span>
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">Total</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-mono flex items-center">
              <Clock className="mr-2 h-5 w-5 text-muted-foreground" />
              Recent Activity Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activitiesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map(i => <Skeleton key={i} className="w-full h-12" />)}
              </div>
            ) : (
              <div className="space-y-4">
                {activities?.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4 p-3 rounded-lg hover:bg-secondary/50 transition-colors border border-transparent hover:border-border">
                    <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                      activity.severity === 'critical' ? 'bg-destructive shadow-[0_0_8px_rgba(220,38,38,0.8)]' :
                      activity.severity === 'high' ? 'bg-orange-500' :
                      activity.severity === 'medium' ? 'bg-yellow-500' : 'bg-primary'
                    }`} />
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none text-foreground">{activity.title}</p>
                      <p className="text-sm text-muted-foreground line-clamp-1">{activity.description}</p>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono whitespace-nowrap">
                      {format(parseISO(activity.timestamp), 'HH:mm')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Region Activity */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-mono flex items-center">
              <Globe className="mr-2 h-5 w-5 text-muted-foreground" />
              Global Hotspots
            </CardTitle>
          </CardHeader>
          <CardContent>
            {regionsLoading ? (
              <Skeleton className="w-full h-[250px]" />
            ) : (
              <div className="space-y-4">
                {regions?.map((region) => (
                  <div key={region.region} className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{region.region}</span>
                      <span className="text-xs text-muted-foreground">{region.virusCount} active threats</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            region.riskLevel === 'critical' ? 'bg-destructive' :
                            region.riskLevel === 'high' ? 'bg-orange-500' :
                            region.riskLevel === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${Math.min(100, (region.events / 50) * 100)}%` }}
                        />
                      </div>
                      <Badge variant="outline" className={`w-16 justify-center font-mono ${
                            region.riskLevel === 'critical' ? 'border-destructive text-destructive' :
                            region.riskLevel === 'high' ? 'border-orange-500 text-orange-500' :
                            region.riskLevel === 'medium' ? 'border-yellow-500 text-yellow-500' : 'border-green-500 text-green-500'
                          }`}>
                        {region.events}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, loading, trend, alert }: { title: string, value: any, icon: React.ReactNode, loading: boolean, trend?: number | null, alert?: boolean }) {
  return (
    <Card className={`bg-card border-border ${alert ? 'border-destructive/50 shadow-[0_0_15px_rgba(220,38,38,0.1)]' : ''}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="flex items-baseline space-x-3">
            <div className={`text-2xl font-bold font-mono ${alert ? 'text-destructive' : 'text-foreground'}`}>
              {value !== undefined ? value : '--'}
            </div>
            {trend !== undefined && trend !== null && (
              <div className={`text-xs font-medium ${trend >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                {trend > 0 ? '+' : ''}{trend}%
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
