# TKH Agents - Real-World Examples

Practical examples from actual TKH Tech projects.

---

## Example 1: ZuriCards - Guest Messages Feature

### Context
ZuriCards needed a feature where event guests could leave well-wishes for celebrants.

### Implementation

```bash
cd /Users/vtchokponhoue/Documents/personal/zuricards
tkh generate domain messages
```

### Fields Configured
```
Entity: Message
Fields:
  - celebrationId: string (required)
  - guestName: string (maxLength: 100)
  - message: string (maxLength: 500)
  - email: string (optional, email validation)
  - approved: boolean (default: false)
  - featured: boolean (default: false)
```

### Customization After Generation

**Added custom query in repository:**
```typescript
// messages.repository.ts
async findByCelebration(celebrationId: string): Promise<Message[]> {
  const result = await this.dynamo.send(
    new QueryCommand({
      TableName: this.table,
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `CELEBRATION#${celebrationId}`,
        ':sk': 'MESSAGE#',
      },
    }),
  );

  return (result.Items ?? []).map(item => {
    const { PK, SK, GSI1PK, GSI1SK, ...message } = item;
    return message as Message;
  });
}
```

**Added moderation endpoints in controller:**
```typescript
// messages.controller.ts
@Patch(':id/approve')
@UseGuards(JwtAuthGuard)
async approve(
  @Param('id') id: string,
  @CurrentUser() user: { userId: string },
): Promise<Message> {
  return this.service.approve(id, user.userId);
}

@Patch(':id/feature')
@UseGuards(JwtAuthGuard)
async feature(
  @Param('id') id: string,
  @CurrentUser() user: { userId: string },
): Promise<Message> {
  return this.service.feature(id, user.userId);
}
```

**Added business logic in service:**
```typescript
// messages.service.ts
async approve(id: string, userId: string): Promise<Message> {
  const message = await this.getById(id, userId);
  await this.repository.update(id, { approved: true });
  
  // Send notification to guest
  await this.notificationsService.send({
    to: message.email,
    template: 'MESSAGE_APPROVED',
    data: { message },
  });
  
  return this.repository.findById(id) as Promise<Message>;
}
```

### Deployment

```bash
# Import module
# Edit: backend/src/nest/app.module.ts
import { MessagesModule } from '@/domains/messages/messages.module';

# Deploy to dev
tkh deploy dev

# Test
curl https://api-dev.zuricards.app/api/v1/messages/celebration/01HXYZ
```

### Results
- **Generation time:** 5 minutes
- **Customization time:** 20 minutes
- **Total time:** 25 minutes
- **Manual time:** 90 minutes
- **Time saved:** 65 minutes (72%)

---

## Example 2: Kaba - Invoice Management

### Context
Kaba accounting SaaS needed invoice tracking with payment integration.

### Implementation

```bash
cd /Users/vtchokponhoue/Documents/personal/kaba
tkh generate domain invoices
```

### Fields Configured
```
Entity: Invoice
Fields:
  - customerId: string (required)
  - businessId: string (required)
  - amount: number (min: 0)
  - currency: string (default: 'XOF')
  - status: string (pending|paid|overdue|cancelled)
  - dueDate: Date
  - items: string[] (invoice line items)
  - paymentMethodId: string (optional)
  - paidAt: Date (optional)
```

### Customization

**Added payment integration:**
```typescript
// invoices.service.ts
async markAsPaid(
  invoiceId: string,
  userId: string,
  paymentId: string
): Promise<Invoice> {
  const invoice = await this.getById(invoiceId, userId);
  
  if (invoice.status === 'paid') {
    throw DomainError.conflict('Invoice already paid');
  }
  
  // Record payment
  await this.paymentsService.recordPayment({
    invoiceId,
    paymentMethodId: invoice.paymentMethodId,
    amount: invoice.amount,
  });
  
  // Update invoice
  await this.repository.update(invoiceId, {
    status: 'paid',
    paidAt: new Date().toISOString(),
  });
  
  // Send receipt
  await this.notificationsService.sendReceipt(invoice);
  
  return this.repository.findById(invoiceId) as Promise<Invoice>;
}
```

**Added batch operations:**
```typescript
// invoices.service.ts
async sendReminders(): Promise<number> {
  const overdue = await this.repository.findOverdue();
  
  for (const invoice of overdue) {
    await this.notificationsService.send({
      to: invoice.customerEmail,
      template: 'INVOICE_REMINDER',
      data: invoice,
    });
    
    await this.repository.update(invoice.id, {
      status: 'overdue',
    });
  }
  
  return overdue.length;
}
```

### Deployment

```bash
# Deploy to staging for testing
tkh deploy staging

# After QA approval
tkh deploy prod --require-approval
```

### Results
- **Generation:** 5 minutes
- **Payment integration:** 30 minutes
- **Testing:** 15 minutes
- **Total:** 50 minutes
- **Manual:** 3 hours
- **Time saved:** 130 minutes (72%)

---

## Example 3: EdSaaS - Student Progress Tracking

### Context
EdSaaS needed to track student progress across courses and modules.

### Implementation

```bash
cd /Users/vtchokponhoue/Documents/personal/edusaas/apps/api
tkh generate domain progress
```

### Fields Configured
```
Entity: Progress
Fields:
  - studentId: string
  - courseId: string
  - moduleId: string
  - completionPercentage: number (0-100)
  - timeSpent: number (minutes)
  - lastAccessedAt: Date
  - status: string (not-started|in-progress|completed)
  - quizScores: number[]
```

### Customization

**Added analytics queries:**
```typescript
// progress.repository.ts
async getCourseStats(courseId: string): Promise<CourseStats> {
  const allProgress = await this.findByCourse(courseId);
  
  return {
    totalStudents: allProgress.length,
    completed: allProgress.filter(p => p.status === 'completed').length,
    averageCompletion: average(allProgress.map(p => p.completionPercentage)),
    averageTime: average(allProgress.map(p => p.timeSpent)),
  };
}
```

**Added gamification:**
```typescript
// progress.service.ts
async updateProgress(
  studentId: string,
  moduleId: string,
  percentComplete: number
): Promise<Progress> {
  const progress = await this.findOrCreate(studentId, moduleId);
  
  await this.repository.update(progress.id, {
    completionPercentage: percentComplete,
    lastAccessedAt: new Date().toISOString(),
    status: percentComplete === 100 ? 'completed' : 'in-progress',
  });
  
  // Award achievement if completed
  if (percentComplete === 100) {
    await this.achievementsService.award(studentId, 'MODULE_COMPLETE', {
      moduleId,
    });
  }
  
  return this.repository.findById(progress.id) as Promise<Progress>;
}
```

### Results
- **Time to prototype:** 30 minutes
- **Client demo:** Next day
- **Client approval:** Immediate
- **Time saved vs manual:** 4 hours

---

## Example 4: TeleMed - Prescription Management

### Context
Telemedicine platform needed digital prescription handling.

### Implementation

```bash
cd /Users/vtchokponhoue/Documents/personal/telemed/packages/backend
tkh generate domain prescriptions
```

### Fields Configured
```
Entity: Prescription
Fields:
  - patientId: string (FHIR patient reference)
  - doctorId: string
  - appointmentId: string
  - medications: string[] (medication codes)
  - dosages: string[]
  - frequencies: string[]
  - duration: number (days)
  - notes: string (optional)
  - pharmacyId: string (optional)
  - status: string (pending|dispensed|expired)
```

### Customization

**Added FHIR compliance:**
```typescript
// prescriptions.service.ts
async create(
  doctorId: string,
  dto: CreatePrescriptionDto
): Promise<Prescription> {
  // Verify doctor license
  await this.verifyDoctorLicense(doctorId);
  
  // Create prescription
  const prescription = await this.repository.create({
    ...dto,
    doctorId,
    status: 'pending',
  });
  
  // Create FHIR MedicationRequest resource
  await this.fhirService.createMedicationRequest({
    patient: { reference: `Patient/${dto.patientId}` },
    practitioner: { reference: `Practitioner/${doctorId}` },
    medicationCodeableConcept: this.mapMedications(dto.medications),
    dosageInstruction: this.mapDosages(dto.dosages, dto.frequencies),
  });
  
  // Notify pharmacy
  if (dto.pharmacyId) {
    await this.notifyPharmacy(prescription);
  }
  
  return prescription;
}
```

**Added security:**
```typescript
// prescriptions.controller.ts
@UseGuards(JwtAuthGuard, DoctorGuard)
@Post()
async create(
  @CurrentUser() user: { userId: string, role: string },
  @Body() dto: CreatePrescriptionDto
): Promise<Prescription> {
  if (user.role !== 'DOCTOR') {
    throw DomainError.forbidden('Only doctors can create prescriptions');
  }
  
  return this.service.create(user.userId, dto);
}
```

### Results
- **Regulatory compliance:** Built-in
- **FHIR integration:** 1 hour
- **Security:** 30 minutes
- **Total:** 2 hours
- **Manual estimate:** 8 hours
- **Time saved:** 6 hours

---

## Example 5: TKH Payments - Transaction Logging

### Context
Payment gateway needed comprehensive transaction logging.

### Implementation

```bash
cd /Users/vtchokponhoue/Documents/personal/tkhpayments/payments
tkh generate domain transaction-logs
```

### Fields Configured
```
Entity: TransactionLog
Fields:
  - transactionId: string
  - gateway: string (stripe|kkiapay|mtn-momo|paystack)
  - type: string (payment|refund|payout)
  - amount: number
  - currency: string
  - status: string (pending|success|failed)
  - metadata: string (JSON)
  - errorCode: string (optional)
  - errorMessage: string (optional)
  - webhookReceived: boolean
  - webhookPayload: string (optional)
```

### Customization

**Added audit trail:**
```typescript
// transaction-logs.service.ts
async logPayment(
  transactionId: string,
  gateway: string,
  data: PaymentData
): Promise<TransactionLog> {
  const log = await this.repository.create({
    transactionId,
    gateway,
    type: 'payment',
    amount: data.amount,
    currency: data.currency,
    status: 'pending',
    metadata: JSON.stringify(data.metadata),
  });
  
  // Publish to analytics
  await this.analyticsService.track('payment_initiated', {
    transactionId,
    gateway,
    amount: data.amount,
  });
  
  return log;
}

async updateStatus(
  transactionId: string,
  status: string,
  error?: Error
): Promise<void> {
  await this.repository.update(transactionId, {
    status,
    errorCode: error?.code,
    errorMessage: error?.message,
  });
  
  // Alert on failures
  if (status === 'failed') {
    await this.alertingService.notify({
      severity: 'high',
      message: `Payment failed: ${transactionId}`,
      gateway,
    });
  }
}
```

### Results
- **Audit compliance:** Immediate
- **Error tracking:** Built-in
- **Analytics integration:** 20 minutes
- **Total:** 35 minutes
- **Manual:** 2.5 hours

---

## Example 6: Multi-Project Deployment Workflow

### Context
Monday morning: Deploy weekend work across 3 projects.

### Implementation

```bash
# Terminal 1: Kaba
cd /Users/vtchokponhoue/Documents/personal/kaba
tkh deploy dev
# Duration: 4m 30s

# Terminal 2: EdSaaS (while Kaba deploying)
cd /Users/vtchokponhoue/Documents/personal/edusaas
tkh deploy dev
# Duration: 5m 10s

# Terminal 3: ZuriCards
cd /Users/vtchokponhoue/Documents/personal/zuricards
tkh deploy dev
# Duration: 4m 45s

# All 3 deployed in ~15 minutes (parallel)
# Manual sequential: 2 hours
# Time saved: 1h 45min
```

---

## Example 7: Emergency Hotfix Deployment

### Context
Production bug: Celebration dates showing in wrong timezone.

### Implementation

```bash
# 1. Fix bug (5 minutes)
cd /Users/vtchokponhoue/Documents/personal/zuricards
code backend/src/domains/celebrations/celebrations.service.ts

# Fix timezone conversion
const eventDate = new Date(dto.eventDate);
const utcDate = new Date(eventDate.getTime() + eventDate.getTimezoneOffset() * 60000);

# 2. Commit
git add .
git commit -m "fix: correct timezone handling for celebration dates"

# 3. Fast deploy (skip tests since bug is critical)
tkh deploy prod --skip-tests --require-approval

# ⚠ Deploy to PROD? yes

# Deployed in 3 minutes
# Bug fixed total time: 8 minutes
```

### Results
- **Detection to fix:** 20 minutes (manual debugging)
- **Deploy time:** 3 minutes (with agents) vs 40 minutes (manual)
- **Total downtime:** 23 minutes vs 60 minutes
- **Customer impact:** Minimized

---

## Example 8: New Developer Onboarding

### Context
New developer joining, needs to learn TKH Tech patterns.

### Day 1 - Setup
```bash
# Clone and install agents
git clone /path/to/tkhagents
cd tkhagents
./install.sh
```

### Day 1 - Learning Exercise
```bash
# Practice project
mkdir ~/learning-project
cd ~/learning-project
npm init -y

# Generate sample domains
tkh generate domain users
tkh generate domain posts
tkh generate domain comments
```

**New developer studies:**
- NestJS module structure
- DynamoDB single-table design
- DTO validation patterns
- Service layer organization
- Error handling with DomainError

### Day 2 - Real Task
```bash
# Assigned: Add "bookmarks" feature to ZuriCards
cd /Users/vtchokponhoue/Documents/personal/zuricards
tkh generate domain bookmarks

# Customize with mentor guidance
# Deploy to dev
tkh deploy dev

# Feature complete on Day 2!
```

### Results
- **Learning curve:** 1 day vs 2 weeks
- **First feature:** Day 2 vs Week 2
- **Code quality:** Consistent from day 1
- **Confidence:** High (generated code as reference)

---

## Example 9: Client Demo Under Pressure

### Context
Friday 3pm: Client wants to see "referral program" feature Monday 9am.

### Friday Evening
```bash
cd /Users/vtchokponhoue/Documents/personal/edusaas
tkh generate domain referrals

# Fields:
# - referrerId: string
# - referredEmail: string
# - referralCode: string
# - status: string
# - rewardAmount: number
# - convertedAt: Date (optional)
```

**Customize (30 minutes):**
```typescript
// referrals.service.ts
async create(userId: string, email: string): Promise<Referral> {
  // Generate unique code
  const referralCode = this.generateCode();
  
  // Create referral
  const referral = await this.repository.create({
    referrerId: userId,
    referredEmail: email,
    referralCode,
    status: 'pending',
    rewardAmount: 1000, // 1000 XOF credit
  });
  
  // Send invitation email
  await this.emailService.send({
    to: email,
    template: 'REFERRAL_INVITATION',
    data: { referralCode, referrerName: user.name },
  });
  
  return referral;
}
```

**Deploy:**
```bash
tkh deploy staging
# Ready for Monday demo
```

### Monday 9am Demo
- Feature works perfectly
- Client impressed
- Deal closes
- Referral program generates 50+ signups in first week

### Results
- **Dev time:** 1 hour Friday evening
- **Demo:** Successful
- **Client satisfaction:** 10/10
- **ROI:** Deal worth $50K closed

---

## Example 10: Batch Domain Generation for New Service

### Context
Starting new microservice: "Analytics Service"

### Implementation

```bash
mkdir /Users/vtchokponhoue/Documents/personal/analytics-service
cd /Users/vtchokponhoue/Documents/personal/analytics-service

# Initialize
npm init -y
# ... setup NestJS project

# Generate all domains in one session
tkh generate domain events       # Track user events
tkh generate domain metrics      # Calculate metrics
tkh generate domain reports      # Generate reports
tkh generate domain dashboards   # Dashboard configs
tkh generate domain exports      # Data exports

# All 5 domains ready in 25 minutes
# Manual: 5 hours
```

### Results
- **5 domains:** 25 minutes
- **Basic service:** Ready day 1
- **Manual estimate:** 2 days
- **Time saved:** 1.5 days (92%)

---

## Lessons Learned

### What Works Best

1. **Start Simple**
   - Generate with 3-5 core fields
   - Add more later by editing

2. **Follow Patterns**
   - Study generated code
   - Apply same patterns to customizations

3. **Test Incrementally**
   - Deploy to dev frequently
   - Catch issues early

4. **Use Branches**
   - Always create Git branches
   - Easy to review and rollback

5. **Document Customizations**
   - Add comments explaining why
   - Future you will thank you

### Common Pitfalls

1. **Too Many Fields Initially**
   - ❌ Trying to model everything upfront
   - ✅ Start small, iterate

2. **Not Testing Locally**
   - ❌ Generate and immediately deploy
   - ✅ Test locally first

3. **Skipping Module Import**
   - ❌ Deploy without importing module
   - ✅ Always import in AppModule

4. **Not Customizing Enough**
   - ❌ Using generated code as-is
   - ✅ Add business logic

5. **Deploying Untested Changes**
   - ❌ Deploy Friday 5pm to production
   - ✅ Deploy Monday morning after testing

---

## Next Steps

1. **Try these examples** on your projects
2. **Document your own use cases**
3. **Share learnings** with team
4. **Iterate and improve**

**Happy coding!** 🚀
