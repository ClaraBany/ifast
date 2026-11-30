import { useAuthStore } from "@auth/authStore";
import { Link, useParams } from "react-router";
import { Car, House, LoaderCircle, Mail, Phone, SquarePen, Users } from "lucide-react";
import { Ripples } from "react-ripples-continued";
import { getProfile } from "./userService";
import { useQuery } from "@tanstack/react-query";
import RetryError from "@shared/components/RetryError";
import { PageHeader } from "@shared/components/navigation/PageHeader";
import ProfilePicture from "@shared/components/ProfilePicture";
import WhatsappLogo from "@assets/whatsapp-logo.svg";
import { NeighborhoodsLabels } from "@shared/types/neighborhoods";

export default function Profile() {
  const authUser = useAuthStore((state) => state.user);
  const { id } = useParams();
  const isUser = authUser?.id == id;

  const {
    data: profile,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["profile", id],
    queryFn: () => getProfile(Number(id)),
  });

  if (isLoading) {
    return (
      <div className="flex-center flex-1">
        <LoaderCircle className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (isError || !profile) {
    return <RetryError onRetry={refetch} isFetching={isFetching} />;
  }

  return (
    <>
      <title>Perfil</title>
      <PageHeader title="Perfil">
        {!isUser && profile.user.phoneNumber && (
          <a
            href={`https://wa.me/55${profile.user.phoneNumber.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="icon-btn"
          >
            <img src={WhatsappLogo} alt="Logo Whatsapp" className="size-6" />
            <Ripples color="var(--ripple-dark)" />
          </a>
        )}
        {isUser && (
          <Link to="/profile/edit" className="icon-btn" aria-label="Editar perfil">
            <SquarePen className="text-secondary" size={24} />
            <Ripples color="var(--ripple-dark)" />
          </Link>
        )}
      </PageHeader>

      <main className="flex-column w-full gap-4">
        <section className="flex-column items-center gap-1">
          <ProfilePicture url={profile.user.pictureUrl} size="xl" />
          <p className="text-center text-lg font-semibold">{profile.user.name}</p>
        </section>

        <section className="flex-column w-full gap-2">
          <h3 className="text-lg">Caronas Concluídas</h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex-column gap-2 rounded-lg bg-white p-3 box-shadow">
              <div className="flex items-center gap-3">
                <div className="flex-center size-8 shrink-0 rounded-full bg-secondary text-white">
                  <Car size={18} />
                </div>
                <p className="font-semibold text-secondary">{profile.ridesAsDriverCount ?? 0}</p>
              </div>
              <p className="text-sm">Como motorista</p>
            </div>

            <div className="flex-column gap-2 rounded-lg bg-white p-3 box-shadow">
              <div className="flex items-center gap-3">
                <div className="flex-center size-8 shrink-0 rounded-full bg-tertiary text-white">
                  <Users size={18} />
                </div>
                <p className="font-semibold text-tertiary">{profile.ridesAsPassengerCount ?? 0}</p>
              </div>
              <p className="text-sm">Como passageiro</p>
            </div>
          </div>
        </section>

        <section className="flex-column w-full gap-3">
          <h3 className="text-lg">Dados pessoais</h3>

          <div className="flex-column w-full gap-3 rounded-2xl bg-white px-4 py-4 sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex-center size-7 shrink-0 rounded-full bg-primary-selected text-primary">
                <Mail size={15} />
              </div>
              <p className="text-sm">
                <span className="mr-1.5 font-semibold">Email</span>
                {profile.user.email}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-center size-7 shrink-0 rounded-full bg-primary-selected text-primary">
                <Phone size={15} />
              </div>
              <p className="text-sm">
                <span className="mr-1.5 font-semibold">Contato</span>
                {profile.user.phoneNumber ?? "(não definido)"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-center size-7 shrink-0 rounded-full bg-primary-selected text-primary">
                <House size={15} />
              </div>
              <p className="text-sm">
                <span className="mr-1.5 font-semibold">Endereço</span>
                {profile.user.address ? NeighborhoodsLabels[profile.user.address] : "(não definido)"}
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
