import type { ReactNode } from "react";
import type { PrivacyInfo } from "@/server/privacy-page";
import { Card, Notice } from "../ui";

// Text of /datenschutz. Pure component (no Next imports) so tests can render it with any PrivacyInfo.
// Operator, contact and service names come from the environment (src/server/privacy-page.ts), never from here.

const P = ({ children }: { children: ReactNode }) => <p className="mb-3 text-sm text-stone-700 last:mb-0">{children}</p>;
const Li = ({ children }: { children: ReactNode }) => <li className="mb-1">{children}</li>;
const Ul = ({ children }: { children: ReactNode }) => <ul className="mb-3 list-disc pl-5 text-sm text-stone-700">{children}</ul>;

export function PrivacyContent({ info }: { info: PrivacyInfo }) {
  return (
    <div className="max-w-2xl space-y-5" data-testid="datenschutz">
      <h1 className="text-2xl font-bold">Datenschutz</h1>
      <P>Was Plan4JU speichert, was es zählt und an wen etwas geht.</P>

      <Card title="Verantwortlich">
        {info.controller ? (
          <p className="whitespace-pre-line text-sm text-stone-700" data-testid="controller">{info.controller}</p>
        ) : (
          <Notice kind="error">Betreiber noch nicht eingetragen. Der Betreiber dieser Installation muss hier Name und Anschrift ergänzen.</Notice>
        )}
        {info.contact ? (
          <p className="mt-3 whitespace-pre-line text-sm text-stone-700" data-testid="contact">Kontakt: {info.contact}</p>
        ) : null}
      </Card>

      <Card title="Was die App speichert">
        <Ul>
          <Li>Dein Konto: Name, E-Mail-Adresse und das Kennwort, nur als Hash (nicht lesbar).</Li>
          <Li>Was die Familie einträgt: Aufgaben, Routinen, Termine, Essen, Einkauf, Rezepte, Wünsche, Orte, Achtsamkeit.</Li>
          <Li>Hochgeladene Bilder, ohne Metadaten wie GPS; nur Mitglieder der Familie sehen sie.</Li>
          <Li>Feedback, das du über die App schickst, auf Wunsch mit Bildschirmfoto; der Betreiber bekommt es auch per E-Mail.</Li>
          <Li>Sicherungen der Datenbank beim Betreiber. Gelöschtes verschwindet erst mit der letzten Sicherung, die es enthält.</Li>
        </Ul>
        <P>
          Für die Anmeldung setzt die App nur notwendige Cookies (Sitzung, gewählte Familie). Nichts davon wird verkauft oder an Dritte
          weitergegeben. Was trotzdem nach außen geht, steht unten.
        </P>
      </Card>

      {info.analytics ? (
        <Card title="Besucherzählung">
          <P>
            Diese Installation zählt Besuche mit <strong data-testid="analytics-name">{info.analytics.name}</strong> (Skript von{" "}
            {info.analytics.host}). Erfasst werden die aufgerufene Seite, die Domain der verweisenden Seite, die Fenstergröße, die Sprache, die
            Zeitzone, der Browser mit Hauptversion, das Betriebssystem, wie weit gescrollt wird und welche externen Links und Downloads
            angeklickt werden.
          </P>
          <Ul>
            <Li>Keine Cookies, keine gespeicherte IP-Adresse.</Li>
            <Li>Meldet dein Browser „Do Not Track“ oder „Global Privacy Control“, wird nicht gezählt.</Li>
            <Li>Seiten mit einem Geheimnis im Link (Einladung, geteilter Wunschzettel, Kennwort zurücksetzen) werden nie gezählt.</Li>
          </Ul>
        </Card>
      ) : null}

      <Card title="Karte und Adresssuche">
        {info.tileHost ? (
          <P>
            Öffnest du die Karte, lädt dein Browser die Kartenbilder von <span data-testid="tile-host">{info.tileHost}</span>. Dieser
            Dienst sieht dabei deine IP-Adresse und den Kartenausschnitt, aber keine Orte oder Daten aus Plan4JU. Wer die Karte nicht
            braucht, kann das Modul in den Einstellungen abschalten.
          </P>
        ) : (
          <P>Die Karte lädt in dieser Installation keine Kartenbilder von außen.</P>
        )}
        <P>
          Die Adresssuche schickt nur den eingegebenen Suchtext über den Server von Plan4JU an Nominatim (OpenStreetMap Foundation), ohne
          Daten von dir oder deiner Familie.
        </P>
      </Card>

      {info.ai ? (
        <Card title="Rezeptidee mit KI">
          <P>
            Fragst du nach einer Rezeptidee, schickt der Server nur die Wunschfelder des Formulars an{" "}
            <span data-testid="ai-provider">{info.ai.provider}</span>: keine Namen, keine Familiendaten, keine gespeicherten Rezepte.
            Ohne diese Funktion geht nichts dorthin.
          </P>
        </Card>
      ) : null}

      <Card title="Deine Rechte">
        <Ul>
          <Li>Auskunft und Export: unter Konto → „Meine Daten herunterladen“ bekommst du deine Daten als Datei.</Li>
          <Li>Löschen: unter Konto → „Konto löschen“; Familien löscht ihr Owner.</Li>
          <Li>Berichtigung, Einschränkung, Widerspruch und alles andere: schreib dem Betreiber.</Li>
          <Li>Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren.</Li>
        </Ul>
      </Card>
    </div>
  );
}
