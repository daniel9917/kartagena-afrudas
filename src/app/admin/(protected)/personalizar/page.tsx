import { requireAdmin } from "@/lib/auth/guards";
import { getHomeLineSettings, getMissionImage, getServices, getTeamMembers } from "@/lib/site/personalization";
import { getAdminLoginBackground } from "@/lib/admin/login-background-server";
import { LINES } from "@/lib/content";
import { AdminLoginBackgroundForm, HomeLineForm, MissionImageForm, NewServiceForm, NewTeamMemberForm, DeleteServiceButton, DeleteTeamMemberButton, EditServiceForm, EditTeamMemberForm, MaterializeServicesButton, MaterializeTeamButton, Img } from "./PersonalizationForms";

export const dynamic = "force-dynamic";

export default async function PersonalizarPage() {
  await requireAdmin();
  const [homeLines, services, team, mission, loginBackground] = await Promise.all([
    getHomeLineSettings(),
    getServices(),
    getTeamMembers(),
    getMissionImage(),
    getAdminLoginBackground(),
  ]);

  const hasDefaultServices = services.some((service) => service.id.startsWith("default-"));
  const hasDefaultTeam = team.some((person) => person.id.startsWith("default-"));

  return (
    <div className="personalize-page">
      <div style={{ marginBottom: "1.25rem" }}>
        <p className="eyebrow">Sitio</p>
        <h1 className="h2" style={{ marginBottom: ".35rem" }}>Personalizar</h1>
        <p className="lead" style={{ marginBottom: 0 }}>Actualiza imágenes y contenidos clave del sitio público.</p>
      </div>

      <section className="admin-card personalize-section" aria-labelledby="p-home">
        <div className="personalize-section__head">
          <div>
            <p className="eyebrow">Inicio</p>
            <h2 className="h3" id="p-home">Tarjetas de líneas</h2>
            <p className="body-copy">Imagen, descripción y etiquetas de las tarjetas de Línea de Creación y Línea de Cuidado.</p>
          </div>
        </div>
        <div className="personalize-grid personalize-grid--two">
          <HomeLineForm line="creacion" title={LINES.creacion.title} initial={homeLines.creacion} />
          <HomeLineForm line="cuidado" title={LINES.cuidado.title} initial={homeLines.cuidado} />
        </div>
      </section>

      <section className="admin-card personalize-section" aria-labelledby="p-services">
        <div className="personalize-section__head">
          <div>
            <p className="eyebrow">Línea Cuidado</p>
            <h2 className="h3" id="p-services">Servicios</h2>
            <p className="body-copy">Agrega, edita o elimina servicios. La imagen es opcional; si no hay imagen se mostrará un marcador.</p>
          </div>
          {hasDefaultServices && <MaterializeServicesButton />}
        </div>
        <div className="personalize-list">
          {services.map((service) => (
            <article key={service.id} className="personalize-item">
              <div className="personalize-item__media">
                {service.imageUrl ? <Img src={service.imageUrl} alt={service.imageAlt} /> : <div className="personalize-item__placeholder" aria-hidden="true" />}
              </div>
              <div className="personalize-item__body">
                <h3>{service.title}</h3>
                <p>{service.shortDescription}</p>
              </div>
              <div className="personalize-item__actions">
                {service.id.startsWith("default-") ? (
                  <span className="craft-note">Predeterminado (hazlo editable para modificarlo)</span>
                ) : (
                  <DeleteServiceButton id={service.id} />
                )}
              </div>
              {!service.id.startsWith("default-") && <EditServiceForm initial={service} />}
            </article>
          ))}
        </div>
        <div className="personalize-subform">
          <h3 className="h3" style={{ fontSize: "1.2rem" }}>Nuevo servicio</h3>
          <NewServiceForm />
        </div>
      </section>

      <section className="admin-card personalize-section" aria-labelledby="p-team">
        <div className="personalize-section__head">
          <div>
            <p className="eyebrow">Nosotrxs</p>
            <h2 className="h3" id="p-team">Equipo</h2>
            <p className="body-copy">Agrega, edita o elimina tarjetas del equipo.</p>
          </div>
          {hasDefaultTeam && <MaterializeTeamButton />}
        </div>
        <div className="personalize-list">
          {team.map((person) => (
            <article key={person.id} className="personalize-item">
              <div className="personalize-item__media personalize-item__media--square">
                {person.imageUrl ? <Img src={person.imageUrl} alt={person.imageAlt} /> : <div className="personalize-item__placeholder" aria-hidden="true" />}
              </div>
              <div className="personalize-item__body">
                <p className="craft-note" style={{ margin: 0 }}>{person.role}</p>
                <h3>{person.name}</h3>
                <p>{person.aboutMe}</p>
              </div>
              <div className="personalize-item__actions">
                {person.id.startsWith("default-") ? (
                  <span className="craft-note">Predeterminado (hazlo editable para modificarlo)</span>
                ) : (
                  <DeleteTeamMemberButton id={person.id} />
                )}
              </div>
              {!person.id.startsWith("default-") && <EditTeamMemberForm initial={person} />}
            </article>
          ))}
        </div>
        <div className="personalize-subform">
          <h3 className="h3" style={{ fontSize: "1.2rem" }}>Nueva persona</h3>
          <NewTeamMemberForm />
        </div>
      </section>

      <section className="admin-card personalize-section" aria-labelledby="p-mission">
        <div className="personalize-section__head">
          <div>
            <p className="eyebrow">Memoria y Raíz</p>
            <h2 className="h3" id="p-mission">Imagen de misión</h2>
            <p className="body-copy">Cambia la imagen principal de la sección de manifiesto.</p>
          </div>
        </div>
        <MissionImageForm initial={mission} />
      </section>

      <section className="admin-card personalize-section" aria-labelledby="p-login-bg">
        <div className="personalize-section__head">
          <div>
            <p className="eyebrow">Acceso admin</p>
            <h2 className="h3" id="p-login-bg">Fondo del inicio de sesión</h2>
            <p className="body-copy">Imagen global (administrada) para el acceso admin. Se guarda en object storage privado y se sirve por proxy.</p>
          </div>
        </div>
        <AdminLoginBackgroundForm currentValue={loginBackground.imageUrl} currentAlt={loginBackground.imageAlt} hasCustomImage={Boolean(loginBackground.imageId)} />
      </section>
    </div>
  );
}
