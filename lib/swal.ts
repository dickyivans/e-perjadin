// lib/swal.ts
import Swal from 'sweetalert2';

export const showToast = (icon: 'success' | 'error' | 'warning' | 'info', title: string) => {
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        background: '#ffffff',
        customClass: {
            popup: 'rounded-3xl shadow-2xl border border-slate-100 p-4',
            title: 'text-sm font-bold text-slate-800 ml-2',
            timerProgressBar: icon === 'success' ? 'bg-indigo-500' : 'bg-red-500',
        }
    });

    Toast.fire({
        icon: icon,
        title: title
    });
};

export const confirmDestructive = async (
    title: string,
    text: string,
    confirmButtonText: string,
    cancelButtonText: string = "Batal"
) => {
    return Swal.fire({
        title,
        text,
        icon: 'warning',
        iconColor: '#f89406', // Warna orange yang lebih elegan
        showCancelButton: true,
        reverseButtons: true,
        background: '#ffffff',
        // PENTING: Matikan styling bawaan agar Tailwind bekerja maksimal
        buttonsStyling: false,
        customClass: {
            popup: 'rounded-[3rem] p-12 shadow-[0_20px_70px_-10px_rgba(0,0,0,0.1)] border border-slate-50',
            title: 'text-3xl font-black text-slate-900 tracking-tight mb-2',
            htmlContainer: 'text-slate-500 font-medium leading-relaxed text-lg mb-8',
            // Desain tombol murni menggunakan Tailwind
            confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.15em] transition-all hover:scale-105 active:scale-95 shadow-xl shadow-indigo-200 ml-4',
            cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-500 px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.15em] transition-all hover:scale-105 active:scale-95',
            actions: 'mt-4'
        },
        showClass: {
            popup: 'animate__animated animate__fadeInUp animate__faster'
        },
        hideClass: {
            popup: 'animate__animated animate__fadeOutDown animate__faster'
        }
    });
};