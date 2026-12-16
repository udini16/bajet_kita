<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_receives_access_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Aiman',
            'email' => 'aiman@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'user' => ['id', 'name', 'email'],
            ])
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.email', 'aiman@example.com');

        $user = User::where('email', 'aiman@example.com')->first();
        $this->assertNotNull($user);
        $this->assertTrue(Hash::check('password123', $user->password));
    }

    public function test_register_validates_duplicate_email_and_password_rules(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);

        // Duplicate email
        $this->postJson('/api/register', [
            'name' => 'Duplicate',
            'email' => 'taken@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Short & unconfirmed password
        $this->postJson('/api/register', [
            'name' => 'Weak',
            'email' => 'weak@example.com',
            'password' => 'short',
            'password_confirmation' => 'mismatch',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_check_email_reports_availability_accurately(): void
    {
        User::factory()->create(['email' => 'existing@example.com']);

        $this->postJson('/api/check-email', ['email' => 'fresh@example.com'])
            ->assertOk()
            ->assertExactJson(['available' => true]);

        $this->postJson('/api/check-email', ['email' => 'existing@example.com'])
            ->assertOk()
            ->assertExactJson(['available' => false]);

        $this->postJson('/api/check-email', ['email' => 'not-an-email'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'siti@example.com',
            'password' => Hash::make('secret123'),
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'siti@example.com',
            'password' => 'secret123',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'user' => ['id', 'name', 'email'],
            ])
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_login_rejects_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'siti@example.com',
            'password' => Hash::make('secret123'),
        ]);

        // Wrong password
        $this->postJson('/api/login', [
            'email' => 'siti@example.com',
            'password' => 'wrongpass',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        // Non-existent email
        $this->postJson('/api/login', [
            'email' => 'ghost@example.com',
            'password' => 'secret123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_authenticated_user_can_fetch_profile_and_guests_are_rejected(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('email', $user->email);
    }

    public function test_user_can_logout_and_current_token_is_revoked(): void
    {
        $user = User::factory()->create();
        $currentToken = $user->createToken('current_session');
        $otherToken = $user->createToken('other_session');

        $this->withToken($currentToken->plainTextToken)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJson(['message' => 'Successfully logged out']);

        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $currentToken->accessToken->id]);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $otherToken->accessToken->id]);
    }

    public function test_user_can_upload_and_replace_profile_picture(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // First upload
        $firstResponse = $this->post('/api/profile/picture', [
            'profile_picture' => UploadedFile::fake()->image('first.jpg', 200, 200),
        ], ['Accept' => 'application/json']);

        $firstResponse->assertOk();
        $firstPath = $user->fresh()->profile_picture;
        $this->assertNotNull($firstPath);
        Storage::disk('public')->assertExists($firstPath);

        // Second upload replaces and deletes old picture
        $secondResponse = $this->post('/api/profile/picture', [
            'profile_picture' => UploadedFile::fake()->image('second.png', 200, 200),
        ], ['Accept' => 'application/json']);

        $secondResponse->assertOk();
        $secondPath = $user->fresh()->profile_picture;
        $this->assertNotEquals($firstPath, $secondPath);
        Storage::disk('public')->assertMissing($firstPath);
        Storage::disk('public')->assertExists($secondPath);
    }

    public function test_profile_picture_upload_rejects_non_image_files(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->post('/api/profile/picture', [
            'profile_picture' => UploadedFile::fake()->create('document.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['profile_picture']);
    }
}
