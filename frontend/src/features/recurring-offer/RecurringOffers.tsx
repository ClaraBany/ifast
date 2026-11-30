import { useQuery } from "@tanstack/react-query";
import { CalendarX, LoaderCircle, Plus, RefreshCcw } from "lucide-react";
import { Link } from "react-router";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import RetryError from "@shared/components/RetryError";
import { PageHeader } from "@shared/components/navigation/PageHeader";
import RecurringOfferCard from "./RecurringOfferCard";
import { getAll } from "./recurringOfferService";
import { MAX_DAYS_AHEAD } from "@shared/constants";
import { getMinDate } from "@shared/utils/dateLimits";

const RECURRING_OFFERS_INTRO_STORAGE_KEY = "ifast-recurring-offers-intro-dismissed";

export default function RecurringOffers() {
  const [introOpen, setIntroOpen] = useState(() => localStorage.getItem(RECURRING_OFFERS_INTRO_STORAGE_KEY) !== "true");
  const [dontShowIntroAgain, setDontShowIntroAgain] = useState(false);
  const {
    data: offers = [],
    isLoading,
    isFetching,
    refetch,
    isError,
  } = useQuery({
    queryKey: ["recurring-offers"],
    queryFn: getAll,
  });

  const activeOffers = offers.filter((offer) => offer.dateLimit >= getMinDate());
  const expiredOffers = offers.filter((offer) => offer.dateLimit < getMinDate());

  return (
    <>
      <title>Ofertas Recorrentes</title>
      <PageHeader title="Ofertas Recorrentes" />

      {isError ? (
        <RetryError onRetry={refetch} isFetching={isFetching} />
      ) : isLoading ? (
        <div className="flex-center flex-1">
          <LoaderCircle className="animate-spin text-primary" size={40} />
        </div>
      ) : (
        <div className="mb-16 flex flex-col gap-7.5">
          {offers.length === 0 ? (
            <p className="text-neutral-dark">Você ainda não tem nenhuma oferta recorrente.</p>
          ) : (
            <>
              {activeOffers.length > 0 && (
                <section>
                  {expiredOffers.length > 0 && (
                    <div className="mb-3 flex items-center gap-2">
                      <RefreshCcw className="text-primary" />
                      <h3>Ativas</h3>
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-7.5 md:grid-cols-2">
                    {activeOffers.map((offer) => (
                      <RecurringOfferCard key={offer.id} offer={offer} isExpired={false} />
                    ))}
                  </div>
                </section>
              )}

              {expiredOffers.length > 0 && (
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <CalendarX className="text-neutral-dark" />
                    <h3>Expiradas</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-7.5 md:grid-cols-2">
                    {expiredOffers.map((offer) => (
                      <RecurringOfferCard key={offer.id} offer={offer} isExpired={true} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      <Link to="/offers/create?recurring=true" className="btn btn-lg fixed right-5 bottom-21 w-fit bg-primary">
        <Plus size={24} />
        Criar Oferta Recorrente
      </Link>

      <Dialog.Root open={introOpen} onOpenChange={setIntroOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="modal-overlay" />
          <Dialog.Content className="modal-content">
            <div className="flex flex-col items-center gap-2 text-primary">
              <RefreshCcw size={40} strokeWidth={1.5} />
              <Dialog.Title className="text-center">Como funcionam as ofertas recorrentes?</Dialog.Title>
            </div>
            <Dialog.Description className="text-center text-pretty">
              Cria caronas automaticamente nos dias da semana que você escolher, até a data limite definida. As caronas
              são geradas com até {MAX_DAYS_AHEAD} dias de antecedência, conforme a data se aproxima, e aparecem em
              Ofertas como qualquer outra.
            </Dialog.Description>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 min-h-0 w-4 accent-primary"
                checked={dontShowIntroAgain}
                onChange={(event) => setDontShowIntroAgain(event.target.checked)}
              />
              Não mostrar novamente
            </label>
            <Dialog.Close asChild>
              <button
                className="btn btn-sm w-fit bg-primary"
                onClick={() => {
                  if (dontShowIntroAgain) {
                    localStorage.setItem(RECURRING_OFFERS_INTRO_STORAGE_KEY, "true");
                  }
                }}
              >
                Entendi
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
