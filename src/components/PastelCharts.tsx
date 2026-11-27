import { formatRupiah } from '../utils/formatters';

export interface BarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

export function AttendanceMonthlyChart({ data }: { data: BarDatum[] }) {
  const maxVal = Math.max(10, ...data.map((d) => d.value + (d.secondaryValue || 0)));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
        {data.map((item) => {
          const hadirH = Math.round((item.value / maxVal) * 100);
          const absenH = Math.round(((item.secondaryValue || 0) / maxVal) * 100);
          return (
            <div key={item.label} className="flex flex-col items-center gap-2 h-full justify-end">
              <span className="text-[11px] font-semibold text-[#6C7A70] tabular-nums">
                {item.value}
              </span>
              <div className="w-full max-w-[34px] h-32 bg-[#FAFAF6] rounded-xl flex flex-col justify-end overflow-hidden border border-[#EEF2EC]">
                {absenH > 0 && (
                  <div
                    style={{ height: `${absenH}%` }}
                    className="w-full bg-[#F6D6C8] transition-all duration-300"
                    title={`Izin/Sakit/Alpa: ${item.secondaryValue}`}
                  />
                )}
                <div
                  style={{ height: `${Math.max(hadirH, item.value > 0 ? 8 : 0)}%` }}
                  className="w-full bg-[#B8CDBB] rounded-t-lg transition-all duration-300"
                  title={`Hadir: ${item.value}`}
                />
              </div>
              <span className="text-xs font-medium text-[#46534A] truncate max-w-full">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-5 text-xs text-[#6C7A70] pt-1 border-t border-[#EFF2ED]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-[#B8CDBB] inline-block" />
          <span>Hadir</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-[#F6D6C8] inline-block" />
          <span>Izin / Sakit / Alpa</span>
        </div>
      </div>
    </div>
  );
}

export function QuranDistributionChart({
  counts,
}: {
  counts: { label: string; count: number; color: string }[];
}) {
  const total = Math.max(
    1,
    counts.reduce((acc, item) => acc + item.count, 0)
  );

  return (
    <div className="space-y-3.5">
      {counts.map((item) => {
        const pct = Math.round((item.count / total) * 100);
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#46534A]">
              <span>{item.label}</span>
              <span className="tabular-nums text-[#6C7A70]">
                {item.count} surat ({pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#FAFAF6] border border-[#EEF2EC] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: item.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SppSummaryChart({
  paidAmount,
  pendingAmount,
  unpaidAmount,
}: {
  paidAmount: number;
  pendingAmount: number;
  unpaidAmount: number;
}) {
  const total = Math.max(1, paidAmount + pendingAmount + unpaidAmount);
  const paidPct = Math.round((paidAmount / total) * 100);
  const pendingPct = Math.round((pendingAmount / total) * 100);
  const unpaidPct = Math.max(0, 100 - paidPct - pendingPct);

  return (
    <div className="space-y-4">
      <div className="h-4 w-full rounded-full bg-[#FAFAF6] overflow-hidden flex border border-[#EEF2EC]">
        <div
          style={{ width: `${paidPct}%` }}
          className="bg-[#B8CDBB] h-full transition-all duration-300"
          title={`Lunas: ${formatRupiah(paidAmount)}`}
        />
        <div
          style={{ width: `${pendingPct}%` }}
          className="bg-[#F8E9B0] h-full transition-all duration-300"
          title={`Menunggu: ${formatRupiah(pendingAmount)}`}
        />
        <div
          style={{ width: `${unpaidPct}%` }}
          className="bg-[#F6D6C8] h-full transition-all duration-300"
          title={`Belum dibayar: ${formatRupiah(unpaidAmount)}`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-[#DCECE2]/60 border border-[#DCECE2]">
          <p className="text-xs text-[#6C7A70]">Sudah Dibayar ({paidPct}%)</p>
          <p className="text-sm font-bold text-[#46534A] tabular-nums mt-0.5">
            {formatRupiah(paidAmount)}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-[#F8E9B0]/60 border border-[#F8E9B0]">
          <p className="text-xs text-[#6C7A70]">Menunggu Konfirmasi</p>
          <p className="text-sm font-bold text-[#46534A] tabular-nums mt-0.5">
            {formatRupiah(pendingAmount)}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-[#F6D6C8]/60 border border-[#F6D6C8]">
          <p className="text-xs text-[#6C7A70]">Belum Dibayar</p>
          <p className="text-sm font-bold text-[#46534A] tabular-nums mt-0.5">
            {formatRupiah(unpaidAmount)}
          </p>
        </div>
      </div>
    </div>
  );
}
