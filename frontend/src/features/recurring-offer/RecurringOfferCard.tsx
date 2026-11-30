import { ArrowRight, LoaderCircle, RefreshCcw, Trash2, Users, Calendar } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NeighborhoodsLabels } from "@shared/types/neighborhoods";
import { weekdayLabels } from "@shared/types/weekdays";
import { formatDepartureDateTime } from "@shared/utils/formatDateTime";
import { DeleteModal } from "@shared/components/modals/DeleteModal";
import { type RecurringOfferSummary } from "./recurringOfferTypes";
import { del } from "./recurringOfferService";
import { Ripples } from "react-ripples-continued";

type RecurringOfferCardProps = {
  offer: RecurringOfferSummary;
  isExpired: boolean;
};

export default function RecurringOfferCard({ offer, isExpired }: RecurringOfferCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const weekdayNames = offer.weekDays.map((day) => weekdayLabels[day]);
  const { fullDate: dateLimit } = formatDepartureDateTime(offer.dateLimit);
  const queryClient = useQueryClient();

  const { mutate: deleteOffer, isPending } = useMutation({
    mutationFn: del,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring-offers"] });
      setDeleteOpen(false);
    },
  });

  return (
    <div className={`card-container ${isExpired ? "border-neutral-dark" : "border-primary"}`}>
      <div className={`card-badge ${isExpired ? "bg-neutral-dark" : "bg-primary"}`}>
        <RefreshCcw className="size-5" />
      </div>

      <Link
        to={`/recurring-offers/${offer.id}/edit`}
        className="flex flex-1 flex-col items-start gap-2 after:absolute after:inset-0 after:content-['']"
      >
        <p className="text-label">
          {NeighborhoodsLabels[offer.origin]} <ArrowRight className="mb-1 inline size-4" />{" "}
          {NeighborhoodsLabels[offer.destination]}
        </p>
        <div className="flex flex-wrap gap-2">
          {weekdayNames.map((label) => (
            <div
              key={label}
              className={`rounded-lg px-2 py-0.5 ${isExpired ? "bg-neutral-light" : "bg-primary-selected"}`}
            >
              {label}
            </div>
          ))}
        </div>
        <div className="flex gap-5">
          <p>Saída: {offer.departureTime.slice(0, 5)}</p>
          {offer.isRoundTrip && offer.returnTime && <p>Volta: {offer.returnTime.slice(0, 5)}</p>}
        </div>

        <div className="flex-center gap-5">
          <div className="flex-center gap-2">
            <Users size={15} />
            <p>Vagas: {offer.seatsCapacity}</p>
          </div>

          <div className="flex-center gap-2">
            <Calendar size={15} />
            <p>Até: {dateLimit}</p>
          </div>
        </div>
      </Link>

      <button
        type="button"
        className="icon-btn h-fit self-center text-danger"
        onClick={() => setDeleteOpen(true)}
        disabled={isPending}
        aria-label="Excluir oferta recorrente"
      >
        {isPending ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
        <Ripples color="var(--ripple-dark)" />
      </button>

      <DeleteModal
        open={deleteOpen}
        title="Excluir Oferta Recorrente"
        message={
          "Tem certeza que deseja excluir essa oferta recorrente?\n As ofertas que já foram criadas não serão alteradas."
        }
        isLoading={isPending}
        onConfirm={() => deleteOffer(offer.id)}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
