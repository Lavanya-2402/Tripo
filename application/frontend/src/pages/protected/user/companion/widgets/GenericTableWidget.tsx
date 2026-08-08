import React from 'react';
import type { TableData } from './shared';

export default function GenericTableWidget({ tableData }: { tableData: TableData }) {
    return (
        <div className="overflow-x-auto border border-slate-200/90 rounded-xl bg-slate-50/50 shadow-2xs custom-scrollbar">
            <table className="w-full border-collapse text-left text-xs min-w-full">
                <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold">
                        {tableData.headers.map((hdr, hIdx) => (
                            <th key={hIdx} className="p-3 font-bold uppercase tracking-wider text-[10px] whitespace-nowrap">{hdr}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                    {tableData.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/80 transition-colors">
                            {row.map((cell, cIdx) => (
                                <td key={cIdx} className="p-3 text-slate-700 font-medium whitespace-nowrap">{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
