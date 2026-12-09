import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Lock, Pencil, Plus, Save, Trash2, Unlock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocalStorage, SEED_EXPENSES, uid, inr, type Expense } from "@/lib/store";

export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { title: "College Expenses — StudentHub" },
      { name: "description", content: "Track college spending, parent payments, and the balance left to cover." },
      { property: "og:title", content: "College Expenses — StudentHub" },
      { property: "og:description", content: "Track college spending, parent payments, and the balance left to cover." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExpensesPage,
});

const CATEGORIES = ["Books", "Supplies", "Transport", "Food", "Printing", "Fees", "Other"];
const CAT_COLORS: Record<string, string> = {
  Books: "bg-sky",
  Supplies: "bg-mint",
  Transport: "bg-coral",
  Food: "bg-viol",
  Printing: "bg-ice/50",
  Fees: "bg-coral/70",
  Other: "bg-ice/30",
};

type ExpensePeriod = "month" | "45days" | "all";

function ExpensesPage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useLocalStorage<Expense[]>("sh_expenses", SEED_EXPENSES);
  const [parentMoney, setParentMoney] = useLocalStorage<number>("sh_parent_money", 0);
  const [period, setPeriod] = useState<ExpensePeriod>("month");
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState<string>("Books");
  const [amount, setAmount] = useState("");
  const [parentMoneyInput, setParentMoneyInput] = useState("0");
  const [editorUnlocked, setEditorUnlocked] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Expense | null>(null);

  useEffect(() => {
    setParentMoneyInput(String(parentMoney));
  }, [parentMoney]);

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthKey = todayKey.slice(0, 7);
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 44);
  const cutoffKey = cutoff.toISOString().slice(0, 10);
  const visibleExpenses = expenses.filter((expense) => {
    if (period === "month") return expense.date.startsWith(monthKey);
    if (period === "45days") return expense.date >= cutoffKey && expense.date <= todayKey;
    return true;
  });
  const periodTotal = visibleExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const allTimeTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const clearedTotal = Math.min(parentMoney, allTimeTotal);
  const outstandingTotal = Math.max(0, allTimeTotal - parentMoney);
  const periodLabel = period === "month" ? "THIS MONTH" : period === "45days" ? "LAST 45 DAYS" : "ALL TIME";
  const byCategory = CATEGORIES.map((name) => ({
    name,
    total: visibleExpenses
      .filter((expense) => expense.category === name)
      .reduce((sum, expense) => sum + expense.amount, 0),
  })).filter((item) => item.total > 0);

  const addExpense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = Number(amount);
    if (!label.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return;
    setExpenses([
      ...expenses,
      {
        id: uid(),
        label: label.trim(),
        category,
        amount: parsedAmount,
        date: new Date().toISOString().slice(0, 10),
      },
    ]);
    setLabel("");
    setAmount("");
  };

  const saveParentMoney = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAmount = Number(parentMoneyInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) return;
    setParentMoney(parsedAmount);
  };

  const unlockEditor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (unlockPassword !== "2007") {
      setPasswordError(true);
      return;
    }
    setEditorUnlocked(true);
    setUnlockOpen(false);
    setUnlockPassword("");
    setPasswordError(false);
  };

  const closeEditor = () => {
    setEditorUnlocked(false);
    setEditingId(null);
    setEditDraft(null);
  };

  const startEditing = (expense: Expense) => {
    setEditingId(expense.id);
    setEditDraft({ ...expense });
  };

  const saveExpenseEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId || !editDraft) return;
    const parsedAmount = Number(editDraft.amount);
    if (!editDraft.label.trim() || !editDraft.date || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return;
    setExpenses(
      expenses.map((expense) =>
        expense.id === editingId
          ? { ...editDraft, label: editDraft.label.trim(), amount: parsedAmount }
          : expense,
      ),
    );
    setEditingId(null);
    setEditDraft(null);
  };

  const cancelExpenseEdit = () => {
    setEditingId(null);
    setEditDraft(null);
  };

  return (
    <div className="max-w-3xl">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.25em] text-mint mb-2">// EXPENSES</p>
          <h1 className="font-display text-4xl sm:text-5xl text-ice leading-[0.9]">College expenses</h1>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value="expenses"
            onValueChange={(value) => {
              if (value === "home") void navigate({ to: "/" });
              if (value === "expenses") void navigate({ to: "/expenses" });
            }}
          >
            <SelectTrigger aria-label="Go to page" className="w-36 border-white/10 bg-white/5 text-ice">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="home">Home</SelectItem>
              <SelectItem value="expenses">Expenses</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={editorUnlocked ? "Lock expense editing" : "Unlock expense editing"}
            title={editorUnlocked ? "Lock expense editing" : "Unlock expense editing"}
            onClick={() => {
              if (editorUnlocked) closeEditor();
              else setUnlockOpen(true);
            }}
          >
            {editorUnlocked ? <Unlock /> : <Lock />}
          </Button>
        </div>
      </header>

      {editorUnlocked && (
        <p className="mb-4 font-mono text-[10px] tracking-[0.15em] text-mint">EDIT MODE · LOCKS AGAIN AFTER RELOAD</p>
      )}

      <section className="glass-card mb-4 p-5 animate-rise" aria-label="Expense totals by period">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-label">{periodLabel}</p>
            <p className="mt-2 font-display text-5xl leading-none text-ice">{inr(periodTotal)}</p>
            <p className="mt-3 font-mono text-[10px] text-ice/40">{visibleExpenses.length} ENTRIES</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Expense period">
            <Button type="button" size="sm" variant={period === "month" ? "default" : "outline"} onClick={() => setPeriod("month")}>
              This month
            </Button>
            <Button type="button" size="sm" variant={period === "45days" ? "default" : "outline"} onClick={() => setPeriod("45days")}>
              45 days
            </Button>
            <Button type="button" size="sm" variant={period === "all" ? "default" : "outline"} onClick={() => setPeriod("all")}>
              All time
            </Button>
          </div>
        </div>
        {byCategory.length > 0 && (
          <>
            <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-white/10">
              {byCategory.map((item) => (
                <div
                  key={item.name}
                  title={`${item.name} ${inr(item.total)}`}
                  className={CAT_COLORS[item.name]}
                  style={{ width: `${(item.total / periodTotal) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 font-mono text-[9px] text-ice/40">
              {byCategory.map((item) => (
                <span key={item.name} className="flex items-center gap-1.5">
                  <span className={`size-2 rounded ${CAT_COLORS[item.name]}`} />
                  {item.name.toUpperCase()} {inr(item.total)}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="glass-card mb-4 grid gap-5 p-5 animate-rise [animation-delay:40ms] sm:grid-cols-[1fr_auto] sm:items-center" aria-label="Parent payments">
        <div>
          <p className="section-label">MONEY FROM PARENTS</p>
          <p className="mt-2 font-display text-4xl leading-none text-ice">{inr(parentMoney)}</p>
          <p className="mt-2 text-xs text-ice/45">Total received · used against all recorded expenses</p>
          <form onSubmit={saveParentMoney} className="mt-4 flex flex-wrap gap-2">
            <Input
              type="number"
              min="0"
              step="1"
              value={parentMoneyInput}
              onChange={(event) => setParentMoneyInput(event.target.value)}
              aria-label="Total money received from parents"
              placeholder="₹ amount received"
              className="w-48 border-white/10 bg-white/5 text-ice [color-scheme:dark]"
            />
            <Button type="submit" size="sm">Save amount</Button>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-5 border-t border-white/10 pt-4 sm:min-w-56 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div>
            <p className="section-label">CLEARED</p>
            <p className="mt-2 font-display text-3xl leading-none text-mint">{inr(clearedTotal)}</p>
          </div>
          <div>
            <p className="section-label">NOT CLEARED</p>
            <p className="mt-2 font-display text-3xl leading-none text-coral">{inr(outstandingTotal)}</p>
          </div>
        </div>
      </section>

      <section className="glass-card mb-4 p-5 animate-rise [animation-delay:60ms]">
        <p className="section-label mb-3">LOG EXPENSE</p>
        <form onSubmit={addExpense} className="flex flex-wrap gap-2">
          <Input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="What was it?"
            aria-label="Expense name"
            required
            className="min-w-40 flex-1 border-white/10 bg-white/5 text-ice placeholder:text-ice/30"
          />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger aria-label="Expense category" className="w-36 border-white/10 bg-white/5 text-ice">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="₹ 0"
            aria-label="Expense amount in rupees"
            required
            className="w-28 border-white/10 bg-white/5 text-ice placeholder:text-ice/30 [color-scheme:dark]"
          />
          <Button type="submit"><Plus /> Add</Button>
        </form>
      </section>

      <div className="space-y-2">
        {[...visibleExpenses]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((expense, index) => {
            const isEditing = editingId === expense.id && editDraft !== null;
            return (
              <div
                key={expense.id}
                className="glass-card flex min-w-0 items-center gap-4 px-5 py-3.5 animate-rise"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                {isEditing && editDraft ? (
                  <form onSubmit={saveExpenseEdit} className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-xs text-ice/55">
                      Name
                      <Input value={editDraft.label} onChange={(event) => setEditDraft({ ...editDraft, label: event.target.value })} required className="mt-1 border-white/10 bg-white/5 text-ice" />
                    </label>
                    <label className="text-xs text-ice/55">
                      Date
                      <Input type="date" value={editDraft.date} onChange={(event) => setEditDraft({ ...editDraft, date: event.target.value })} required className="mt-1 border-white/10 bg-white/5 text-ice [color-scheme:dark]" />
                    </label>
                    <label className="text-xs text-ice/55">
                      Category
                      <Select value={editDraft.category} onValueChange={(value) => setEditDraft({ ...editDraft, category: value })}>
                        <SelectTrigger aria-label="Edit expense category" className="mt-1 border-white/10 bg-white/5 text-ice">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </label>
                    <label className="text-xs text-ice/55">
                      Amount in rupees
                      <Input type="number" min="1" step="1" value={editDraft.amount} onChange={(event) => setEditDraft({ ...editDraft, amount: Number(event.target.value) })} required className="mt-1 border-white/10 bg-white/5 text-ice [color-scheme:dark]" />
                    </label>
                    <div className="flex gap-2 sm:col-span-2 sm:justify-end">
                      <Button type="button" variant="outline" onClick={cancelExpenseEdit}><X /> Cancel</Button>
                      <Button type="submit"><Save /> Save changes</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <span className={`size-2.5 shrink-0 rounded-full ${CAT_COLORS[expense.category] ?? "bg-ice/30"}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ice">{expense.label}</p>
                      <p className="font-mono text-[10px] text-ice/40">{expense.category.toUpperCase()} · {expense.date}</p>
                    </div>
                    <span className="ml-auto shrink-0 font-display text-xl text-ice">{inr(expense.amount)}</span>
                    {editorUnlocked && (
                      <div className="flex shrink-0 items-center">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${expense.label}`} title="Edit expense" onClick={() => startEditing(expense)}>
                          <Pencil />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${expense.label}`} title="Delete expense" onClick={() => setExpenses(expenses.filter((item) => item.id !== expense.id))}>
                          <Trash2 />
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        {visibleExpenses.length === 0 && <p className="py-6 text-center text-sm text-ice/40">No expenses in this period.</p>}
      </div>

      <Dialog
        open={unlockOpen}
        onOpenChange={(open) => {
          setUnlockOpen(open);
          if (!open) {
            setUnlockPassword("");
            setPasswordError(false);
          }
        }}
      >
        <DialogContent className="border-white/10 bg-panel text-ice">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Unlock expense editing</DialogTitle>
            <DialogDescription className="text-ice/50">Enter the password to edit or remove saved expenses. Editing locks again after a reload.</DialogDescription>
          </DialogHeader>
          <form onSubmit={unlockEditor} className="space-y-4">
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={unlockPassword}
              onChange={(event) => {
                setUnlockPassword(event.target.value);
                setPasswordError(false);
              }}
              aria-label="Editing password"
              placeholder="Password"
              className="border-white/10 bg-white/5 text-ice"
            />
            {passwordError && <p role="alert" className="text-sm text-coral">That password didn’t match.</p>}
            <DialogFooter>
              <Button type="submit"><Unlock /> Unlock</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}