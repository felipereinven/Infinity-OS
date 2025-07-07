import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  change: string;
  changeType: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  iconColor: string;
  iconBgColor: string;
}

export default function StatsCard({
  title,
  value,
  change,
  changeType,
  icon: Icon,
  iconColor,
  iconBgColor,
}: StatsCardProps) {
  const changeColorClass = changeType === "positive" 
    ? "text-success-600" 
    : changeType === "negative" 
    ? "text-danger-500" 
    : "text-gray-500";

  return (
    <Card className="bg-white dark:bg-gray-800 overflow-hidden border border-gray-200 dark:border-gray-700">
      <CardContent className="p-5">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className={`w-8 h-8 ${iconBgColor} rounded-md flex items-center justify-center`}>
              <Icon className={`${iconColor} h-4 w-4`} />
            </div>
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-300 truncate">{title}</dt>
              <dd className="text-lg font-semibold text-gray-900 dark:text-gray-100">{value}</dd>
            </dl>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-center text-sm">
            <span className={`font-medium ${changeColorClass}`}>{change}</span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">vs mes anterior</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
