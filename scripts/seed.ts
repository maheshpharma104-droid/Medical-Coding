/* Seeds catalogue data (roles, permissions, plans, error categories, code systems,
 * course tracks, project templates) and fictional demo tenants/users for development.
 * Idempotent: safe to run repeatedly. Uses MIGRATION_DATABASE_URL (owner role). */
import { Client } from "pg";
import { ROLES, PERMISSIONS, ROLE_PERMISSIONS } from "../src/lib/auth/rbac";
import { DEFAULT_BRANDING } from "../src/lib/branding/config";
import { UNITS, lessonKey } from "../src/content/lessons";
import { hashPassword } from "../src/lib/auth/password";
import { seedDemoCoding } from "../db/seed/demo-seed";
import { PROJECT_TEMPLATES, COURSE_TRACKS, ERROR_CATEGORIES, PLANS, CODE_SYSTEMS, RELEASE_REGISTRY } from "../db/seed/catalogue";

export async function seed(url: string, opts: { demoPassword?: string; quiet?: boolean } = {}) {
  const c = new Client({ connectionString: url });
  await c.connect();
  const log = (...a: unknown[]) => { if (!opts.quiet) console.log(...a); };
  try {
    await c.query("begin");

    for (const [key, r] of Object.entries(ROLES)) {
      await c.query(
        `insert into roles(key,name,description,rank,is_platform) values ($1,$2,$3,$4,$5)
         on conflict (key) do update set name=excluded.name, description=excluded.description, rank=excluded.rank, is_platform=excluded.is_platform`,
        [key, r.name, r.description, r.rank, key === "super_admin"],
      );
    }
    for (const [key, description] of Object.entries(PERMISSIONS)) {
      await c.query(
        `insert into permissions(key,module,description) values ($1,$2,$3)
         on conflict (key) do update set description=excluded.description`,
        [key, key.split(".")[0], description],
      );
    }
    await c.query("delete from role_permissions");
    for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
      for (const p of perms) await c.query("insert into role_permissions values ($1,$2)", [role, p]);
    }
    await c.query(
      `insert into branding_settings(app_name, tagline, primary_color, primary_hover, accent_color, highlight_color, login_headline, login_subtext)
       select $1,$2,$3,$4,$5,$6,$7,$8 where not exists (select 1 from branding_settings where institution_id is null)`,
      [DEFAULT_BRANDING.appName, DEFAULT_BRANDING.tagline, DEFAULT_BRANDING.primaryColor, DEFAULT_BRANDING.primaryHover,
        DEFAULT_BRANDING.accentColor, DEFAULT_BRANDING.highlightColor, DEFAULT_BRANDING.loginHeadline, DEFAULT_BRANDING.loginSubtext]);
    // Move the platform default to the new look, unless an administrator has already customised it.
    await c.query(
      `update branding_settings set primary_color=$1, primary_hover=$2, accent_color=$3, highlight_color=$4, login_headline=$5, login_subtext=$6
       where institution_id is null and primary_color in ('#14365C','#14365c')`,
      [DEFAULT_BRANDING.primaryColor, DEFAULT_BRANDING.primaryHover, DEFAULT_BRANDING.accentColor, DEFAULT_BRANDING.highlightColor, DEFAULT_BRANDING.loginHeadline, DEFAULT_BRANDING.loginSubtext]);
    log("rbac:", Object.keys(ROLES).length, "roles,", Object.keys(PERMISSIONS).length, "permissions");

    for (const e of ERROR_CATEGORIES) {
      await c.query(`insert into error_categories values ($1,$2,$3) on conflict (key) do update set label=excluded.label, default_severity=excluded.default_severity`, [e.key, e.label, e.severity]);
    }
    for (const p of PLANS) {
      await c.query(
        `insert into plans(key,name,monthly_price_inr,annual_price_inr,trial_days,seat_based,entitlements,limits)
         values ($1,$2,$3,$4,$5,$6,$7,$8)
         on conflict (key) do update set name=excluded.name, trial_days=excluded.trial_days, seat_based=excluded.seat_based,
           entitlements=excluded.entitlements, limits=excluded.limits`,
        [p.key, p.name, null, null, p.trialDays, p.seatBased, p.entitlements, JSON.stringify(p.limits)],
      );
    }
    for (const s of CODE_SYSTEMS) {
      await c.query(
        `insert into code_systems values ($1,$2,$3,$4,$5) on conflict (key) do update set name=excluded.name, steward=excluded.steward, licence_model=excluded.licence_model, notes=excluded.notes`,
        [s.key, s.name, s.steward, s.licenceModel, s.notes],
      );
    }
    for (const r of RELEASE_REGISTRY) {
      await c.query(
        `insert into code_set_releases(code_system,version_label,source_name,source_url,publication_date,effective_date,expiration_date,validation_status,licence_status,is_demo_subset,notes)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         on conflict (code_system, version_label) do update set source_name=excluded.source_name, source_url=excluded.source_url, notes=excluded.notes`,
        [r.system, r.version, r.source, r.url, r.published ?? null, r.effective, r.expires ?? null, r.validation, r.licence, r.demoSubset, r.notes],
      );
    }
    await c.query(
      `insert into licensed_data_sources(code_system, provider, status)
       select 'CPT', 'American Medical Association (CPT licence)', 'not_configured'
       where not exists (select 1 from licensed_data_sources where code_system = 'CPT')`,
    );

    // Platform course catalogue (content authored in Phase 2; stays draft until then)
    for (const [i, t] of COURSE_TRACKS.entries()) {
      await c.query(
        `insert into courses(institution_id, slug, title, track, level, summary, status, sort_order)
         values (null,$1,$2,$3,$4,$5,'draft',$6)
         on conflict (coalesce(institution_id, '00000000-0000-0000-0000-000000000000'::uuid), slug)
         do update set title=excluded.title, summary=excluded.summary, sort_order=excluded.sort_order`,
        [t.slug, t.title, t.track, t.level, t.summary, i],
      );
    }

    // Learning path: lessons and knowledge checks from src/content/lessons.ts (published).
    let lessonCount = 0;
    for (const u of UNITS) {
      const course = (await c.query(`select id from courses where institution_id is null and slug = $1`, [u.course])).rows[0];
      if (!course) throw new Error(`course ${u.course} missing for unit ${u.key}`);
      await c.query(`update courses set status = 'published' where id = $1`, [course.id]);
      for (const [i, l] of u.lessons.entries()) {
        const body = l.cards.map((k) => `## ${k.title}\n${k.body}`).join("\n\n");
        const { rows } = await c.query(
          `insert into lessons(course_id, slug, title, objectives, body_md, est_minutes, sort_order, status) values ($1,$2,$3,$4,$5,$6,$7,'published')
           on conflict (course_id, slug) do update set title=excluded.title, objectives=excluded.objectives, body_md=excluded.body_md, est_minutes=excluded.est_minutes, sort_order=excluded.sort_order, status='published'
           returning id`, [course.id, lessonKey(u.key, l.slug), l.title, l.objectives, body, l.minutes, i]);
        await c.query(`delete from lesson_checks where lesson_id = $1`, [rows[0].id]);
        for (const [qi, q] of l.checks.entries()) {
          // Rotate choices so the right answer is not always first (deterministic).
          const rot = (qi + i) % q.choices.length;
          const choices = [...q.choices.slice(rot), ...q.choices.slice(0, rot)];
          await c.query(`insert into lesson_checks(lesson_id, prompt, choices, answer_index, explanation) values ($1,$2,$3,$4,$5)`,
            [rows[0].id, q.prompt, JSON.stringify(choices), choices.indexOf(q.choices[q.answer]), q.explanation]);
        }
        lessonCount++;
      }
    }
    // Remove lessons that are no longer in the content file (and their progress) so the path stays consistent.
    const keep = UNITS.flatMap((u) => u.lessons.map((l) => lessonKey(u.key, l.slug)));
    await c.query(`delete from lessons l using courses c where c.id = l.course_id and c.institution_id is null and l.slug like '%--%' and not (l.slug = any($1))`, [keep]);
    log("learning:", lessonCount, "published lessons in", UNITS.length, "units");

    for (const p of PROJECT_TEMPLATES) {
      const { rows } = await c.query(
        `insert into projects(institution_id, code, name, fictional_client, specialty, kind, description, scope_of_work, status,
            productivity_target_per_day, quality_target_pct, tat_target_hours)
         values (null,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         on conflict (coalesce(institution_id, '00000000-0000-0000-0000-000000000000'::uuid), code)
         do update set name=excluded.name, fictional_client=excluded.fictional_client, description=excluded.description,
           scope_of_work=excluded.scope_of_work, productivity_target_per_day=excluded.productivity_target_per_day,
           quality_target_pct=excluded.quality_target_pct, tat_target_hours=excluded.tat_target_hours
         returning id`,
        [p.code, p.name, p.client, p.specialty, p.kind, p.description, p.scope, p.status, p.productivity, p.quality, p.tatHours],
      );
      const projectId = rows[0].id;
      await c.query("delete from project_documents where project_id = $1", [projectId]);
      for (const d of p.documents) {
        await c.query(`insert into project_documents(project_id, doc_type, title, body_md) values ($1,$2,$3,$4)`, [projectId, d.type, d.title, d.body]);
      }
    }
    log("catalogue:", PROJECT_TEMPLATES.length, "projects,", COURSE_TRACKS.length, "course tracks");

    // ---------------------------------------------------------- fictional demo tenants
    const tenants = [
      { slug: "medcodeiq-platform", name: "Medical Coding Platform", kind: "platform" },
      { slug: "lumenridge-demo", name: "Lumenridge Coding Institute (fictional demo tenant)", kind: "institution" },
      { slug: "harbourline-demo", name: "Harbourline Training Co. (fictional demo tenant)", kind: "corporate" },
    ];
    const tenantIds: Record<string, string> = {};
    for (const t of tenants) {
      const { rows } = await c.query(
        `insert into institutions(name, slug, kind, is_fictional) values ($1,$2,$3,true)
         on conflict (slug) do update set name = excluded.name returning id`,
        [t.name, t.slug, t.kind],
      );
      tenantIds[t.slug] = rows[0].id;
    }

    const pw = opts.demoPassword ?? process.env.DEMO_PASSWORD;
    if (pw) {
      const hash = await hashPassword(pw);
      const users: { email: string; name: string; role: keyof typeof ROLES; tenant: string }[] = [
        { email: "superadmin@demo.medcodeiq.test", name: "Avery Platform (demo)", role: "super_admin", tenant: "medcodeiq-platform" },
        { email: "admin@lumenridge.demo.medcodeiq.test", name: "Rowan Ellis (demo)", role: "institution_admin", tenant: "lumenridge-demo" },
        { email: "lead@lumenridge.demo.medcodeiq.test", name: "Priya Nair (demo)", role: "team_lead", tenant: "lumenridge-demo" },
        { email: "auditor@lumenridge.demo.medcodeiq.test", name: "Jordan Okafor (demo)", role: "quality_auditor", tenant: "lumenridge-demo" },
        { email: "trainer@lumenridge.demo.medcodeiq.test", name: "Sam Varghese (demo)", role: "trainer", tenant: "lumenridge-demo" },
        { email: "coder@lumenridge.demo.medcodeiq.test", name: "Casey Menon (demo)", role: "professional_coder", tenant: "lumenridge-demo" },
        { email: "student@lumenridge.demo.medcodeiq.test", name: "Alex Kumar (demo)", role: "student", tenant: "lumenridge-demo" },
        { email: "intern@lumenridge.demo.medcodeiq.test", name: "Morgan Das (demo)", role: "intern", tenant: "lumenridge-demo" },
        { email: "billing@lumenridge.demo.medcodeiq.test", name: "Robin Iyer (demo)", role: "billing_specialist", tenant: "lumenridge-demo" },
        { email: "provider@lumenridge.demo.medcodeiq.test", name: "Dr. Kai Loren (fictional provider)", role: "simulated_provider", tenant: "lumenridge-demo" },
        { email: "student@harbourline.demo.medcodeiq.test", name: "Taylor Reid (demo)", role: "student", tenant: "harbourline-demo" },
      ];
      for (const u of users) {
        const inst = tenantIds[u.tenant];
        const { rows } = await c.query(
          `insert into users(institution_id, email, full_name, password_hash, email_verified_at, status, is_demo)
           values ($1,$2,$3,$4,now(),'active',true)
           on conflict (email) do update set password_hash = excluded.password_hash, full_name = excluded.full_name,
             failed_logins = 0, locked_until = null
           returning id`,
          [inst, u.email, u.name, hash],
        );
        const uid = rows[0].id;
        await c.query(`insert into user_roles(user_id, role_key, institution_id) values ($1,$2,$3) on conflict do nothing`, [uid, u.role, inst]);
        await c.query(
          `insert into notifications(institution_id, user_id, kind, title, body, link)
           select $1,$2,'system','Welcome',
             'This is a development environment with fictional demo data. Modules marked "Planned" are not built yet.', '/app'
           where not exists (select 1 from notifications where user_id = $2 and kind = 'system')`,
          [inst, uid],
        );
      }
      // Demo training batch so trainers can assign charts to a whole group at once.
      const lum = tenantIds["lumenridge-demo"];
      let batchId = (await c.query(`select id from batches where institution_id = $1 and name = 'Batch A · Jan 2027 (demo)'`, [lum])).rows[0]?.id;
      if (!batchId) batchId = (await c.query(
        `insert into batches(institution_id, name, starts_on, ends_on, trainer_id, status)
         select $1, 'Batch A · Jan 2027 (demo)', date '2027-01-04', date '2027-03-31', id, 'active' from users where email = 'trainer@lumenridge.demo.medcodeiq.test' returning id`, [lum])).rows[0].id;
      await c.query(
        `insert into batch_members(batch_id, user_id, institution_id)
         select $1, id, $2 from users where email in ('student@lumenridge.demo.medcodeiq.test','intern@lumenridge.demo.medcodeiq.test','coder@lumenridge.demo.medcodeiq.test')
         on conflict do nothing`, [batchId, lum]);
      await c.query(
        `insert into subscriptions(institution_id, plan_key, billing_cycle, status, seats, current_period_start, current_period_end, provider)
         select id, 'free_demo', 'none', 'trialing', null, now(), now() + interval '30 days', 'manual' from institutions i
         where i.kind <> 'platform' and not exists (select 1 from subscriptions s where s.institution_id = i.id)`,
      );
      log("demo:", users.length, "fictional users across", tenants.length, "tenants");
      const dc = await seedDemoCoding(c, tenantIds);
      log("coding demo:", dc.codes, "demo codes,", dc.cases, "fictional cases,", dc.allocations, "new allocations");
    } else {
      log("DEMO_PASSWORD not set: skipped demo users");
    }

    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}

if (process.argv[1]?.endsWith("seed.ts")) {
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) { console.error("MIGRATION_DATABASE_URL is not set"); process.exit(1); }
  seed(url).catch((e) => { console.error(e); process.exit(1); });
}
