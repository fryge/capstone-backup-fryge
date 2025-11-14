import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface DateRangeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onApply?: (from?: Date, to?: Date) => void;
}

export function DateRangeDialog({
    open,
    onOpenChange,
    onApply,
}: DateRangeDialogProps) {
    const [startDate, setStartDate] = useState<Date>();
    const [endDate, setEndDate] = useState<Date>();
    const { toast } = useToast();

    const handleApply = () => {
        toast({
            title: "Date Range Applied",
            description: `Filtering data from ${
                startDate ? format(startDate, "PPP") : "start"
            } to ${endDate ? format(endDate, "PPP") : "end"}`,
        });
        onApply?.(startDate, endDate);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Select Date Range</DialogTitle>
                    <DialogDescription>
                        Choose a custom date range for analytics and reporting
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {startDate
                                            ? format(startDate, "PPP")
                                            : "Pick start date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={startDate}
                                        onSelect={setStartDate}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <Label>End Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {endDate
                                            ? format(endDate, "PPP")
                                            : "Pick end date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={endDate}
                                        onSelect={setEndDate}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <div className="flex gap-2 mt-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const today = new Date();
                                const week = new Date(
                                    today.getTime() - 7 * 24 * 60 * 60 * 1000
                                );
                                setStartDate(week);
                                setEndDate(today);
                            }}
                        >
                            Last 7 Days
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const today = new Date();
                                const month = new Date(
                                    today.getTime() - 30 * 24 * 60 * 60 * 1000
                                );
                                setStartDate(month);
                                setEndDate(today);
                            }}
                        >
                            Last 30 Days
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const today = new Date();
                                const quarter = new Date(
                                    today.getTime() - 90 * 24 * 60 * 60 * 1000
                                );
                                setStartDate(quarter);
                                setEndDate(today);
                            }}
                        >
                            Last Quarter
                        </Button>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button onClick={handleApply}>Apply Range</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
