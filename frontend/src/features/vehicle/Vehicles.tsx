import VehicleCard from "./VehicleCard";
import { getAll } from "./vehicleService";
import { LoaderCircle, Plus } from "lucide-react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@shared/components/navigation/PageHeader";
import RetryError from "@shared/components/RetryError";

export default function Vehicles() {
  const {
    data: vehicles = [],
    isLoading,
    isFetching,
    refetch,
    isError,
  } = useQuery({
    queryKey: ["vehicles"],
    queryFn: getAll,
  });

  if (isLoading) {
    return (
      <div className="flex-center flex-1">
        <LoaderCircle className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (isError) {
    return <RetryError onRetry={refetch} isFetching={isFetching} />;
  }

  return (
    <>
      <title>Veículos</title>
      <PageHeader title="Meus veículos" />

      <div className="mb-16 cards-grid">
        {vehicles.length === 0 ? (
          <p className="no-content">Você ainda não tem nenhum veículo cadastrado.</p>
        ) : (
          vehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)
        )}
      </div>

      <Link to={"/vehicles/create"} className="btn btn-lg fixed right-5 bottom-21 w-fit bg-primary">
        <Plus size={24} />
        Cadastrar Veículo
      </Link>
    </>
  );
}
